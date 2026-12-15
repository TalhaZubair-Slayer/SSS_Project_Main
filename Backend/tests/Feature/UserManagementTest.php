<?php

namespace Tests\Feature;

use App\Http\Middleware\EnsureUserRole;
use App\Models\Company;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    private function makeUser(array $overrides = []): User
    {
        $key = (string) Str::uuid();

        return User::create(array_merge([
            'name' => 'Test Administrator',
            'username' => 'admin-' . $key,
            'email' => $key . '@example.test',
            'phone' => null,
            'password' => 'old-password-123',
            'role' => 'admin',
            'status' => 'active',
            'company_id' => null,
        ], $overrides));
    }

    private function makeCompany(string $type = 'client'): Company
    {
        return Company::create([
            'company_name' => 'Test ' . ucfirst($type) . ' ' . Str::random(6),
            'company_type' => $type,
            'status' => 'active',
        ]);
    }

    public function test_edit_without_new_password_preserves_password_and_admin_role_clears_company(): void
    {
        $actor = $this->makeUser();
        $supplier = $this->makeCompany('staff_supplier');
        $target = $this->makeUser([
            'role' => 'client',
            'company_id' => $supplier->id,
            'username' => 'client-' . Str::random(8),
        ]);
        $originalHash = $target->password;

        $this->actingAs($actor, 'sanctum')
            ->putJson('/api/admin/users/' . $target->id, [
                'name' => 'Updated Account Name',
                'role' => 'admin',
                'company_id' => null,
            ])
            ->assertOk()
            ->assertJsonPath('user.role', 'admin')
            ->assertJsonPath('user.company_id', null);

        $target->refresh();
        $this->assertSame('Updated Account Name', $target->name);
        $this->assertNull($target->company_id);
        $this->assertSame($originalHash, $target->password);
        $this->assertTrue(Hash::check('old-password-123', $target->password));
    }

    public function test_client_user_can_be_deactivated_and_reactivated_without_deleting_record(): void
    {
        $actor = $this->makeUser();
        $company = $this->makeCompany('staff_supplier');
        $target = $this->makeUser([
            'role' => 'client',
            'company_id' => $company->id,
            'username' => 'client-' . Str::random(8),
        ]);
        $target->createToken('test-session');

        $this->actingAs($actor, 'sanctum')
            ->deleteJson('/api/admin/users/' . $target->id)
            ->assertOk();

        $target->refresh();
        $this->assertSame('inactive', $target->status);
        $this->assertDatabaseHas('users', ['id' => $target->id, 'status' => 'inactive']);
        $this->assertSame(0, $target->tokens()->count());

        $this->putJson('/api/admin/users/' . $target->id, ['status' => 'active'])
            ->assertOk();

        $this->assertDatabaseHas('users', ['id' => $target->id, 'status' => 'active']);
    }

    public function test_current_administrator_cannot_deactivate_or_demote_themselves(): void
    {
        $admin = $this->makeUser();
        $company = $this->makeCompany('client');

        $this->actingAs($admin, 'sanctum')
            ->deleteJson('/api/admin/users/' . $admin->id)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('user');

        $this->putJson('/api/admin/users/' . $admin->id, [
            'role' => 'client',
            'company_id' => $company->id,
        ])->assertUnprocessable()->assertJsonValidationErrors('user');

        $this->assertDatabaseHas('users', [
            'id' => $admin->id,
            'role' => 'admin',
            'status' => 'active',
        ]);
    }

    public function test_last_active_administrator_is_protected_even_for_a_stale_admin_session(): void
    {
        $lastAdmin = $this->makeUser();
        $staleAdmin = $this->makeUser([
            'status' => 'inactive',
            'username' => 'stale-' . Str::random(8),
        ]);
        $company = $this->makeCompany('client');

        // Exercise the controller guard directly behind auth; the normal role
        // middleware also blocks an inactive account from using an old session.
        $this->withoutMiddleware(EnsureUserRole::class);
        $this->actingAs($staleAdmin, 'sanctum')
            ->putJson('/api/admin/users/' . $lastAdmin->id, [
                'role' => 'client',
                'company_id' => $company->id,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('user');

        $this->assertDatabaseHas('users', [
            'id' => $lastAdmin->id,
            'role' => 'admin',
            'status' => 'active',
        ]);

        $this->deleteJson('/api/admin/users/' . $lastAdmin->id)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('user');
    }

    public function test_inactive_account_cannot_log_in_or_use_admin_endpoints(): void
    {
        $inactiveAdmin = $this->makeUser(['status' => 'inactive']);

        $this->postJson('/api/login', [
            'login' => $inactiveAdmin->username,
            'password' => 'old-password-123',
        ])->assertUnprocessable();

        $this->actingAs($inactiveAdmin, 'sanctum')
            ->getJson('/api/admin/users')
            ->assertForbidden();
    }

    public function test_client_login_must_be_linked_to_a_client_or_staff_supplier_company(): void
    {
        $admin = $this->makeUser();
        $invalidCompany = $this->makeCompany('other');

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/users', [
                'name' => 'Invalid Company User',
                'username' => 'invalid-company-' . Str::random(8),
                'email' => Str::uuid() . '@example.test',
                'password' => 'password-123',
                'role' => 'client',
                'company_id' => $invalidCompany->id,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('company_id');
    }
}
