<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\JobPosition;
use App\Models\Staff;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StaffController extends Controller
{
    // List and search staff
    public function index(Request $request)
    {
        $query = Staff::with(['employer:id,company_name', 'jobPosition:id,name'])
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

    // Create a staff profile
    public function store(Request $request)
    {
        $validated = $request->validate([
            'staff_code' => ['required', 'string', 'max:255', 'unique:staff,staff_code'],

            'user_id' => [
                'nullable',
                'integer',
                'unique:staff,user_id',
                Rule::exists('users', 'id')->where('role', 'staff'),
            ],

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

    // Update a staff profile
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

            'user_id' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::unique('staff', 'user_id')->ignore($staff->id),
                Rule::exists('users', 'id')->where('role', 'staff'),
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

        $staff->update($validated);

        return response()->json([
            'message' => 'Staff profile updated successfully.',
            'staff' => $staff->fresh()->load([
                'employer:id,company_name',
                'jobPosition:id,name',
            ]),
        ]);
    }

    // Deactivate staff instead of permanently deleting the record
    public function destroy(Staff $staff)
    {
        if ($staff->employment_status === 'terminated') {
            return response()->json([
                'message' => 'This staff member is already terminated.',
            ], 422);
        }

        $staff->update([
            'employment_status' => 'inactive',
        ]);

        return response()->json([
            'message' => 'Staff profile deactivated successfully.',
        ]);
    }
}

