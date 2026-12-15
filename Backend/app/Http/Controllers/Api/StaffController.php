<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\JobPosition;
use App\Models\Staff;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class StaffController extends Controller
{
    // List and search staff
    public function index(Request $request)
    {
        $query = Staff::with(['employer:id,company_name', 'jobPosition:id,name', 'user:id,name,phone,role,status'])
            ->withCount(['documents', 'licenses', 'shiftAssignments']);

        if ($request->filled('search')) {
            $search = $request->search;

            $query->where(function ($q) use ($search) {
                $q->where('staff_code', 'like', "%{$search}%")
                    ->orWhere('first_name', 'like', "%{$search}%")
                    ->orWhere('middle_name', 'like', "%{$search}%")
                    ->orWhere('last_name', 'like', "%{$search}%")
                    ->orWhere('known_as', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        if ($request->filled('employment_status')) {
            $query->where('employment_status', $request->employment_status);
        }

        if ($request->filled('employment_type')) {
            $query->where('employment_type', $request->employment_type);
        }

        if ($request->filled('employer_company_id')) {
            $query->where('employer_company_id', $request->employer_company_id);
        }

        if ($request->filled('job_position_id')) {
            $query->where('job_position_id', $request->job_position_id);
        }

        return response()->json(
            $query->orderBy('first_name')->paginate(15)
        );
    }

    // A staff member can retrieve only the profile linked to their own login.
    public function myProfile(Request $request)
    {
        $staff = $request->user()->staff()
            ->with([
                'employer:id,company_name',
                'jobPosition:id,name',
            ])
            ->first();

        if (!$staff || $staff->employment_status !== 'active') {
            return response()->json([
                'message' => 'No active staff profile is linked to this account.',
            ], 403);
        }

        return response()->json(['data' => $staff]);
    }

    // Create a staff profile
    public function store(Request $request)
    {
        $validated = $request->validate([
            'staff_code' => ['required', 'string', 'max:255', 'unique:staff,staff_code'],

            'employer_company_id' => [
                'nullable',
                'integer',
                Rule::exists('companies', 'id')->where('company_type', 'staff_supplier'),
            ],

            'job_position_id' => [
                'nullable',
                'integer',
                'exists:job_positions,id',
            ],

            'first_name' => ['required', 'string', 'max:255'],
            'middle_name' => ['nullable', 'string', 'max:255'],
            'last_name' => ['nullable', 'string', 'max:255'],
            'known_as' => ['nullable', 'string', 'max:255'],
            'date_of_birth' => ['nullable', 'date', 'before:today'],

            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],

            'address_line_1' => ['nullable', 'string', 'max:255'],
            'address_line_2' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:255'],
            'county' => ['nullable', 'string', 'max:255'],
            'postcode' => ['nullable', 'string', 'max:20'],
            'country' => ['sometimes', 'required', 'string', 'max:255'],

            'employment_type' => [
                'sometimes',
                Rule::in(['full_time', 'part_time', 'casual', 'contractor', 'temporary']),
            ],

            'employment_status' => [
                'sometimes',
                Rule::in(['active', 'inactive', 'suspended', 'terminated']),
            ],

            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],

            'max_weekly_hours' => ['nullable', 'numeric', 'min:0', 'max:999.99'],
            'can_drive' => ['sometimes', 'boolean'],
            'profile_photo_path' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
        ]);

        $staff = Staff::create($validated);

        return response()->json([
            'message' => 'Staff profile created successfully.',
            'staff' => $staff->load([
                'employer:id,company_name',
                'jobPosition:id,name',
            ]),
        ], 201);
    }

    // View one staff profile
    public function show(Staff $staff)
    {
        return response()->json(
            $staff->load([
                'employer',
                'jobPosition',
                'user:id,name,email,username,role',
                'documents',
                'licenses',
                'availabilities',
                'siteRestrictions',
                'shiftAssignments',
            ])
        );
    }

    // Update a staff profile and keep an activated login account in sync.
    public function update(Request $request, Staff $staff)
    {
        $validated = $request->validate([
            'staff_code' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('staff', 'staff_code')->ignore($staff->id),
            ],
            'employer_company_id' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('companies', 'id')->where('company_type', 'staff_supplier'),
            ],
            'job_position_id' => [
                'sometimes',
                'nullable',
                'integer',
                'exists:job_positions,id',
            ],
            'first_name' => ['sometimes', 'required', 'string', 'max:255'],
            'middle_name' => ['nullable', 'string', 'max:255'],
            'last_name' => ['nullable', 'string', 'max:255'],
            'known_as' => ['nullable', 'string', 'max:255'],
            'date_of_birth' => ['nullable', 'date', 'before:today'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'address_line_1' => ['nullable', 'string', 'max:255'],
            'address_line_2' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:255'],
            'county' => ['nullable', 'string', 'max:255'],
            'postcode' => ['nullable', 'string', 'max:20'],
            'country' => ['sometimes', 'required', 'string', 'max:255'],
            'employment_type' => [
                'sometimes',
                Rule::in(['full_time', 'part_time', 'casual', 'contractor', 'temporary']),
            ],
            'employment_status' => [
                'sometimes',
                Rule::in(['active', 'inactive', 'suspended', 'terminated']),
            ],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'max_weekly_hours' => ['nullable', 'numeric', 'min:0', 'max:999.99'],
            'can_drive' => ['sometimes', 'boolean'],
            'profile_photo_path' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
        ]);

        return DB::transaction(function () use ($staff, $validated) {
            $lockedStaff = Staff::query()->lockForUpdate()->findOrFail($staff->id);
            $linkedUser = $lockedStaff->user_id
                ? User::query()->lockForUpdate()->find($lockedStaff->user_id)
                : null;

            $nextEmploymentStatus = $validated['employment_status'] ?? $lockedStaff->employment_status;
            $nextPhone = array_key_exists('phone', $validated)
                ? $validated['phone']
                : $lockedStaff->phone;
            $normalizedPhone = $this->normalizeStaffPhone($nextPhone);

            if ($linkedUser && $nextEmploymentStatus === 'active') {
                if (!preg_match('/^0[0-9]{10}$/', $normalizedPhone)) {
                    throw ValidationException::withMessages([
                        'phone' => ['An active staff login requires a valid 11-digit mobile number beginning with 0.'],
                    ]);
                }

                $phoneInUse = User::query()
                    ->where('phone', $normalizedPhone)
                    ->where('id', '!=', $linkedUser->id)
                    ->exists();

                if ($phoneInUse) {
                    throw ValidationException::withMessages([
                        'phone' => ['This mobile number is already used by another login account.'],
                    ]);
                }
            }

            $lockedStaff->update($validated);

            if ($linkedUser) {
                $linkedUser->name = $this->staffDisplayName($lockedStaff);
                if (array_key_exists('phone', $validated)) {
                    $phoneChanged = $linkedUser->phone !== ($normalizedPhone ?: null);
                    $linkedUser->phone = $normalizedPhone ?: null;
                    if ($phoneChanged) {
                        $linkedUser->tokens()->delete();
                    }
                }

                // Never automatically reactivate a staff login.
                // Reactivation requires the administrator to issue a fresh PIN.
                if ($nextEmploymentStatus !== 'active') {
                    $linkedUser->status = 'inactive';
                    $linkedUser->tokens()->delete();
                }

                $linkedUser->save();
                if ($linkedUser->status !== 'active') {
                    $linkedUser->tokens()->delete();
                }
            }

            return response()->json([
                'message' => 'Staff profile updated successfully.',
                'staff' => $lockedStaff->fresh()->load([
                    'employer:id,company_name',
                    'jobPosition:id,name',
                    'user:id,name,phone,role,status',
                ]),
            ]);
        });
    }

    /** Create a staff login or issue a replacement PIN. The PIN is returned once only. */
    public function activateLogin(Staff $staff)
    {
        return DB::transaction(function () use ($staff) {
            $lockedStaff = Staff::query()->lockForUpdate()->findOrFail($staff->id);

            if ($lockedStaff->employment_status !== 'active') {
                throw ValidationException::withMessages([
                    'staff' => ['Only active staff members can have an active login account.'],
                ]);
            }

            $phone = $this->normalizeStaffPhone($lockedStaff->phone);
            if (!preg_match('/^0[0-9]{10}$/', $phone)) {
                throw ValidationException::withMessages([
                    'phone' => ['Enter a valid 11-digit mobile number beginning with 0 before activating staff login.'],
                ]);
            }

            $user = $lockedStaff->user_id
                ? User::query()->lockForUpdate()->find($lockedStaff->user_id)
                : User::query()->where('phone', $phone)->lockForUpdate()->first();

            if ($user && $user->role !== 'staff') {
                throw ValidationException::withMessages([
                    'phone' => ['This mobile number is already linked to a non-staff login account.'],
                ]);
            }

            if ($user) {
                $linkedToAnotherStaff = Staff::query()
                    ->where('user_id', $user->id)
                    ->where('id', '!=', $lockedStaff->id)
                    ->exists();

                if ($linkedToAnotherStaff) {
                    throw ValidationException::withMessages([
                        'phone' => ['This staff login is already linked to another staff profile.'],
                    ]);
                }
            }

            $phoneInUse = User::query()
                ->where('phone', $phone)
                ->when($user, fn ($query) => $query->where('id', '!=', $user->id))
                ->exists();

            if ($phoneInUse) {
                throw ValidationException::withMessages([
                    'phone' => ['This mobile number is already assigned to another login account.'],
                ]);
            }

            $isNewAccount = !$user;
            $previousPasswordHash = $user?->password;
            $user ??= new User();

            do {
                $temporaryPin = (string) random_int(100000, 999999);
            } while ($previousPasswordHash && Hash::check($temporaryPin, $previousPasswordHash));

            $user->name = $this->staffDisplayName($lockedStaff);
            $user->phone = $phone;
            $user->role = 'staff';
            $user->status = 'active';
            // The User model's hashed cast stores only a password hash, never this PIN.
            $user->password = $temporaryPin;
            $user->save();
            // Resetting a PIN also invalidates any previously issued API sessions.
            $user->tokens()->delete();

            $lockedStaff->user()->associate($user);
            $lockedStaff->save();

            return response()->json([
                'message' => $isNewAccount
                    ? 'Staff login activated. Share the temporary PIN securely; it will not be shown again.'
                    : 'Staff login PIN reset. The previous PIN is no longer valid.',
                'staff' => $lockedStaff->fresh()->load('user:id,name,phone,role,status'),
                'temporary_pin' => $temporaryPin,
            ], $isNewAccount ? 201 : 200);
        });
    }

    private function normalizeStaffPhone(?string $phone): string
    {
        return preg_replace('/[\s().-]/', '', trim((string) $phone));
    }

    private function staffDisplayName(Staff $staff): string
    {
        return implode(' ', array_filter([
            $staff->first_name,
            $staff->middle_name,
            $staff->last_name,
        ])) ?: ($staff->known_as ?: 'Vigil Staff');
    }

    // Deactivate staff and revoke their linked login sessions without deleting history.
    public function destroy(Staff $staff)
    {
        return DB::transaction(function () use ($staff) {
            $lockedStaff = Staff::query()->lockForUpdate()->findOrFail($staff->id);

            if ($lockedStaff->employment_status === 'terminated') {
                return response()->json([
                    'message' => 'This staff member is already terminated.',
                ], 422);
            }

            $lockedStaff->update(['employment_status' => 'inactive']);

            if ($lockedStaff->user_id) {
                $linkedUser = User::query()->lockForUpdate()->find($lockedStaff->user_id);
                if ($linkedUser) {
                    $linkedUser->update(['status' => 'inactive']);
                    $linkedUser->tokens()->delete();
                }
            }

            return response()->json([
                'message' => 'Staff profile deactivated successfully. Linked login access was also disabled.',
            ]);
        });
    }
}

