<?php

namespace Tests\Feature;

use App\Models\Staff;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class StaffLoginActivationTest extends TestCase
{
    use RefreshDatabase;

    private function makeAdmin(): User
    {
        $key = (string) Str::uuid();

        return User::create([
            'name' => 'Test Administrator',
            'username' => 'admin-' . $key,
            'email' => $key . '@example.test',
            'password' => 'admin-password-123',
            'role' => 'admin',
            'status' => 'active',
        ]);
    }

    private function makeStaff(array $overrides = []): Staff
    {
        return Staff::create(array_merge([
            'staff_code' => 'VGL-' . Str::upper(Str::random(8)),
            'first_name' => 'Amina',
            'middle_name' => 'Noor',
            'last_name' => 'Khan',
            'phone' => '07123 456789',
            'employment_status' => 'active',
        ], $overrides));
    }

    public function test_admin_can_activate_staff_login_and_staff_can_login_with_issued_pin(): void
    {
        $admin = $this->makeAdmin();
        $staff = $this->makeStaff();

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/staff/' . $staff->id . '/activate-login')
            ->assertCreated()
            ->assertJsonStructure(['message', 'staff', 'temporary_pin']);

        $pin = $response->json('temporary_pin');
        $this->assertMatchesRegularExpression('/^[0-9]{6}$/', $pin);

        $staff->refresh();
        $this->assertNotNull($staff->user_id);
        $this->assertSame('staff', $staff->user->role);
        $this->assertSame('active', $staff->user->status);
        $this->assertSame('07123456789', $staff->user->phone);
        $this->assertTrue(Hash::check($pin, $staff->user->password));

        $login = $this->postJson('/api/login', [
            'login' => '07123456789',
            'password' => $pin,
        ])->assertOk()->assertJsonPath('user.role', 'staff');

        // Clear the administrator guard so this request authenticates
        // using the staff member's newly issued Sanctum token.
        app('auth')->forgetGuards();

        $this->withToken($login->json('token'))
            ->getJson('/api/staff/me')
            ->assertOk()
            ->assertJsonPath('data.id', $staff->id)
            ->assertJsonPath('data.first_name', 'Amina');
    }

    public function test_reissuing_staff_pin_invalidates_the_previous_pin(): void
    {
        $admin = $this->makeAdmin();
        $staff = $this->makeStaff();
        $first = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/staff/' . $staff->id . '/activate-login')
            ->assertCreated()
            ->json('temporary_pin');

        $firstLogin = $this->postJson('/api/login', [
            'login' => '07123456789',
            'password' => $first,
        ])->assertOk();
        $staff->refresh();
        $this->assertSame(1, $staff->user->tokens()->count());

        $secondResponse = $this->postJson('/api/admin/staff/' . $staff->id . '/activate-login')
            ->assertOk();
        $this->assertSame(0, $staff->fresh()->user->tokens()->count());
        $second = $secondResponse->json('temporary_pin');

        $this->assertNotSame($first, $second);
        $this->postJson('/api/login', [
            'login' => '07123456789',
            'password' => $first,
        ])->assertUnprocessable();

        $this->postJson('/api/login', [
            'login' => '07123456789',
            'password' => $second,
        ])->assertOk();
    }

    public function test_inactive_staff_cannot_be_given_a_login(): void
    {
        $admin = $this->makeAdmin();
        $staff = $this->makeStaff(['employment_status' => 'inactive']);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/staff/' . $staff->id . '/activate-login')
            ->assertUnprocessable();

        $this->assertDatabaseCount('users', 1);
        $this->assertNull($staff->fresh()->user_id);
    }

    public function test_changing_staff_employment_status_disables_and_reenables_linked_login(): void
    {
        $admin = $this->makeAdmin();
        $staff = $this->makeStaff();
        $activation = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/staff/' . $staff->id . '/activate-login')
            ->assertCreated();

        $this->putJson('/api/admin/staff/' . $staff->id, [
            'employment_status' => 'inactive',
        ])->assertOk();

        $this->assertSame('inactive', $staff->fresh()->user->status);
        $this->postJson('/api/login', [
            'login' => '07123456789',
            'password' => $activation->json('temporary_pin'),
        ])->assertUnprocessable();

        $this->putJson('/api/admin/staff/' . $staff->id, [
            'employment_status' => 'active',
        ])->assertOk();

        // Employment reactivation must not restore the old login.
        $this->assertSame('inactive', $staff->fresh()->user->status);

        $this->postJson('/api/login', [
            'login' => '07123456789',
            'password' => $activation->json('temporary_pin'),
        ])->assertUnprocessable();

        // An administrator must issue a fresh PIN.
        $freshActivation = $this->postJson(
            '/api/admin/staff/' . $staff->id . '/activate-login'
        )->assertOk();

        $this->assertSame('active', $staff->fresh()->user->status);

        $this->postJson('/api/login', [
            'login' => '07123456789',
            'password' => $freshActivation->json('temporary_pin'),
        ])->assertOk();
    }

    public function test_deactivating_staff_disables_and_revokes_linked_login(): void
    {
        $admin = $this->makeAdmin();
        $staff = $this->makeStaff();
        $activation = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/staff/' . $staff->id . '/activate-login')
            ->assertCreated();
        $staff->refresh();
        $staff->user->createToken('staff-session');

        $this->deleteJson('/api/admin/staff/' . $staff->id)->assertOk();

        $this->assertSame('inactive', $staff->fresh()->employment_status);
        $this->assertSame('inactive', $staff->fresh()->user->status);
        $this->assertSame(0, $staff->fresh()->user->tokens()->count());

        $this->postJson('/api/login', [
            'login' => '07123456789',
            'password' => $activation->json('temporary_pin'),
        ])->assertUnprocessable();
    }
}
