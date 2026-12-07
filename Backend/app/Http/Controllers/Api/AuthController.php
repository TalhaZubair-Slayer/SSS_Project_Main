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
        $validated = $request->validate([
            'login_type' => 'required|in:admin,client,staff',
            'login' => 'required|string',
            'password' => 'required|string',
        ]);

        $user = null;

        // Admin and Client login
        if (in_array($validated['login_type'], ['admin', 'client'])) {
            $user = User::where(function ($query) use ($validated) {
                $query->where('username', $validated['login'])
                      ->orWhere('email', $validated['login']);
            })
            ->where('role', $validated['login_type'])
            ->first();
        }

        // Staff login
        if ($validated['login_type'] === 'staff') {
            $user = User::where('phone', $validated['login'])
                ->where('role', 'staff')
                ->first();
        }

        // Verify password or PIN
        if (!$user || !Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'login' => ['The provided login details are incorrect.'],
            ]);
        }

        // Create Sanctum API token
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