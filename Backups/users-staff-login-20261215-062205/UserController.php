<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $query = User::query()->with('company:id,company_name');

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();

            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('username', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        if ($request->filled('role')) {
            $query->where('role', $request->role);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        return response()->json(
            $query->whereIn('role', ['admin', 'client'])
                ->orderBy('name')
                ->paginate(15)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:255', 'unique:users,username'],
            'email' => ['nullable', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:20', 'unique:users,phone'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', Rule::in(['admin', 'client'])],
            'company_id' => [
                Rule::requiredIf($request->input('role') === 'client'),
                'nullable',
                Rule::exists('companies', 'id')->whereIn('company_type', ['client', 'staff_supplier']),
            ],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
        ]);

        if ($validated['role'] === 'admin') {
            $validated['company_id'] = null;
        }

        $validated['status'] = $validated['status'] ?? 'active';

        $user = User::create($validated);

        return response()->json([
            'message' => 'User created successfully.',
            'user' => $user->load('company:id,company_name'),
        ], 201);
    }

    public function show(User $user)
    {
        abort_unless(in_array($user->role, ['admin', 'client'], true), 404);

        return response()->json([
            'user' => $user->load('company:id,company_name'),
        ]);
    }

    public function update(Request $request, User $user)
    {
        abort_unless(in_array($user->role, ['admin', 'client'], true), 404);

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'username' => [
                'sometimes', 'required', 'string', 'max:255',
                Rule::unique('users', 'username')->ignore($user->id),
            ],
            'email' => [
                'sometimes', 'nullable', 'email', 'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'phone' => [
                'sometimes', 'nullable', 'string', 'max:20',
                Rule::unique('users', 'phone')->ignore($user->id),
            ],
            'password' => ['sometimes', 'nullable', 'string', 'min:8'],
            'role' => ['sometimes', 'required', Rule::in(['admin', 'client'])],
            'company_id' => [
                'sometimes',
                'nullable',
                Rule::exists('companies', 'id')->whereIn('company_type', ['client', 'staff_supplier']),
            ],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
        ]);

        $newRole = $validated['role'] ?? $user->role;
        $newCompany = array_key_exists('company_id', $validated)
            ? $validated['company_id']
            : $user->company_id;

        if ($newRole === 'client' && !$newCompany) {
            throw ValidationException::withMessages([
                'company_id' => ['Please select a client company for this user.'],
            ]);
        }

        if ($newRole === 'admin') {
            $validated['company_id'] = null;
        }

        if (empty($validated['password'] ?? null)) {
            unset($validated['password']);
        }

        if ($user->id === $request->user()->id) {
            if (($validated['role'] ?? $user->role) !== 'admin' ||
                ($validated['status'] ?? $user->status) !== 'active') {
                throw ValidationException::withMessages([
                    'user' => ['You cannot remove your own admin access or deactivate your own account.'],
                ]);
            }
        }

        $this->protectLastAdmin($user, $validated);

        $user->update($validated);

        return response()->json([
            'message' => 'User updated successfully.',
            'user' => $user->fresh()->load('company:id,company_name'),
        ]);
    }

    public function destroy(Request $request, User $user)
    {
        abort_unless(in_array($user->role, ['admin', 'client'], true), 404);

        if ($user->id === $request->user()->id) {
            throw ValidationException::withMessages([
                'user' => ['You cannot deactivate your own account.'],
            ]);
        }

        $this->protectLastAdmin($user, ['status' => 'inactive']);

        $user->update(['status' => 'inactive']);

        return response()->json([
            'message' => 'User deactivated successfully. Their records have been retained.',
        ]);
    }

    private function protectLastAdmin(User $user, array $changes): void
    {
        $willLoseAdmin = $user->role === 'admin' &&
            (($changes['role'] ?? 'admin') !== 'admin' ||
             ($changes['status'] ?? 'active') !== 'active');

        if ($willLoseAdmin &&
            User::where('role', 'admin')->where('status', 'active')->count() <= 1) {
            throw ValidationException::withMessages([
                'user' => ['The last active admin account cannot be removed or deactivated.'],
            ]);
        }
    }
}
