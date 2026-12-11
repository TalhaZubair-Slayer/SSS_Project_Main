<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\CompanyContact;
use Illuminate\Http\Request;

class CompanyContactController extends Controller
{
    public function index(Company $company)
    {
        return response()->json([
            'company' => $company->company_name,
            'contacts' => $company->contacts()->orderBy('first_name')->paginate(15),
        ]);
    }

    public function store(Request $request, Company $company)
    {
        $validated = $request->validate([
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'job_title' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'notes' => ['nullable', 'string'],
        ]);

        $contact = $company->contacts()->create($validated);

        return response()->json([
            'message' => 'Company contact created successfully.',
            'contact' => $contact,
        ], 201);
    }

    public function show(Company $company, CompanyContact $contact)
    {
        abort_unless($contact->company_id === $company->id, 404);

        return response()->json([
            'contact' => $contact,
        ]);
    }

    public function update(Request $request, Company $company, CompanyContact $contact)
    {
        abort_unless($contact->company_id === $company->id, 404);

        $validated = $request->validate([
            'first_name' => ['sometimes', 'required', 'string', 'max:100'],
            'last_name' => ['sometimes', 'required', 'string', 'max:100'],
            'job_title' => ['sometimes', 'nullable', 'string', 'max:100'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'notes' => ['sometimes', 'nullable', 'string'],
        ]);

        $contact->update($validated);

        return response()->json([
            'message' => 'Company contact updated successfully.',
            'contact' => $contact->fresh(),
        ]);
    }

    public function destroy(Company $company, CompanyContact $contact)
    {
        abort_unless($contact->company_id === $company->id, 404);

        $contact->delete();

        return response()->json([
            'message' => 'Company contact deleted successfully.',
        ]);
    }
}
