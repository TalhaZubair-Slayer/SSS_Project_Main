<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        // Validate login information
        $validated = $request->validate([
            'login' => 'required|string',
            'password' => 'required|string',
        ]);

        $login = trim($validated['login']);

        // Remove spaces and common formatting from phone numbers
        $normalizedPhone = preg_replace('/[\s().-]/', '', $login);

        $isPhone = preg_match('/^0[0-9]{10}$/', $normalizedPhone);

        // Find the account using username, email or phone
        $users = User::where(function ($query) use ($login, $normalizedPhone, $isPhone) {
            $query->where('username', $login)
                  ->orWhere('email', $login);

            if ($isPhone) {
                $query->orWhere('phone', $normalizedPhone);
            }
        })->get();

        // Reject missing or ambiguous accounts
        if ($users->count() !== 1) {
            throw ValidationException::withMessages([
                'login' => ['The provided login details are incorrect.'],
            ]);
        }

        $user = $users->first();

        // Check whether the account is allowed to log in
        if ($user->status !== 'active') {
            throw ValidationException::withMessages([
                'login' => ['Your account is inactive or suspended.'],
            ]);
        }

        // Only Admin, Client and Staff accounts are allowed
        if (!in_array($user->role, ['admin', 'client', 'staff'])) {
            throw ValidationException::withMessages([
                'login' => ['Invalid account role.'],
            ]);
        }

        // Staff login is allowed only when a linked employment profile is active.
        if ($user->role === 'staff') {
            $staffProfile = $user->staff;
            if (!$staffProfile || $staffProfile->employment_status !== 'active') {
                throw ValidationException::withMessages([
                    'login' => ['This staff account is not linked to an active staff profile.'],
                ]);
            }
        }

        // Staff must use their phone number and a six-digit PIN.
        if ($user->role === 'staff') {
            if (!$isPhone || !preg_match('/^[0-9]{6}$/', $validated['password'])) {
                throw ValidationException::withMessages([
                    'login' => ['Staff must use their phone number and six-digit PIN.'],
                ]);
            }
        }

        // Verify the password or PIN
        if (!Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'login' => ['The provided login details are incorrect.'],
            ]);
        }

        // Create authentication token
        $token = $user->createToken('vigil-auth-token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful.',
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'phone' => $user->phone,
                'email' => $user->email,
                'role' => $user->role,
                'status' => $user->status,
            ],
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logout successful.',
        ]);
    }
}
