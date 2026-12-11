<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Staff;
use App\Models\StaffLicense;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class StaffLicenseController extends Controller
{
    // List all licences belonging to a staff member
    public function index($staffId)
    {
        $staff = Staff::findOrFail($staffId);

        $licenses = $staff->licenses()
            ->with('verifier:id,name')
            ->latest()
            ->paginate(15);

        return response()->json($licenses);
    }

    // Create a new licence
    public function store(Request $request, $staffId)
    {
        $staff = Staff::findOrFail($staffId);

        $validated = $request->validate([
            'license_type' => 'required|string|max:100',
            'license_number' => 'required|string|max:255|unique:staff_licenses,license_number',
            'issuing_authority' => 'nullable|string|max:255',
            'issue_date' => 'nullable|date',
            'expiry_date' => 'nullable|date|after_or_equal:issue_date',
            'file' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',
            'notes' => 'nullable|string',
        ]);

        $path = null;

        if ($request->hasFile('file')) {
            $path = $request->file('file')->store('staff-licenses');
        }

        $license = $staff->licenses()->create([
            'license_type' => $validated['license_type'],
            'license_number' => $validated['license_number'],
            'issuing_authority' => $validated['issuing_authority'] ?? null,
            'issue_date' => $validated['issue_date'] ?? null,
            'expiry_date' => $validated['expiry_date'] ?? null,
            'file_path' => $path,
            'verification_status' => 'pending',
            'notes' => $validated['notes'] ?? null,
        ]);

        return response()->json([
            'message' => 'Staff licence created successfully.',
            'license' => $license,
        ], 201);
    }

    // View a single licence
    public function show($staffId, $licenseId)
    {
        $staff = Staff::findOrFail($staffId);

        $license = $staff->licenses()
            ->with('verifier:id,name')
            ->findOrFail($licenseId);

        return response()->json($license);
    }

    // Update licence details
    public function update(Request $request, $staffId, $licenseId)
    {
        $staff = Staff::findOrFail($staffId);

        $license = $staff->licenses()->findOrFail($licenseId);

        $validated = $request->validate([
            'license_type' => 'sometimes|required|string|max:100',
            'license_number' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('staff_licenses', 'license_number')
                    ->ignore($license->id),
            ],
            'issuing_authority' => 'nullable|string|max:255',
            'issue_date' => 'nullable|date',
            'expiry_date' => 'nullable|date|after_or_equal:issue_date',
            'file' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',
            'notes' => 'nullable|string',
        ]);

        unset($validated['file']);

        if ($request->hasFile('file')) {
            $newPath = $request->file('file')->store('staff-licenses');

            if ($license->file_path) {
                Storage::disk('local')->delete($license->file_path);
            }

            $validated['file_path'] = $newPath;
        }

        $license->update($validated);

        return response()->json([
            'message' => 'Staff licence updated successfully.',
            'license' => $license->fresh(),
        ]);
    }

    // Delete a licence and its uploaded file
    public function destroy($staffId, $licenseId)
    {
        $staff = Staff::findOrFail($staffId);

        $license = $staff->licenses()->findOrFail($licenseId);

        if ($license->file_path) {
            Storage::disk('local')->delete($license->file_path);
        }

        $license->delete();

        return response()->json([
            'message' => 'Staff licence deleted successfully.',
        ]);
    }

    // Verify or reject a licence
    public function verify(Request $request, $staffId, $licenseId)
    {
        $staff = Staff::findOrFail($staffId);

        $license = $staff->licenses()->findOrFail($licenseId);

        $validated = $request->validate([
            'verification_status' => 'required|in:verified,rejected',
        ]);

        $license->update([
            'verification_status' => $validated['verification_status'],
            'verified_by' => $request->user()->id,
            'verified_at' => now(),
        ]);

        return response()->json([
            'message' => 'Licence verification updated successfully.',
            'license' => $license->load('verifier:id,name'),
        ]);
    }
}

