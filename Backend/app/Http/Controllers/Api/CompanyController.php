<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CompanyController extends Controller
{
    public function index(Request $request)
    {
        $query = Company::query()
            ->withCount(['contacts', 'contracts', 'sites', 'staff']);

        if ($request->filled('search')) {
            $search = $request->search;

            $query->where(function ($q) use ($search) {
                $q->where('company_name', 'like', "%{$search}%")
                  ->orWhere('trading_name', 'like', "%{$search}%")
                  ->orWhere('registration_number', 'like', "%{$search}%");
            });
        }

        if ($request->filled('company_type')) {
            $query->where('company_type', $request->company_type);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        return response()->json(
            $query->orderBy('company_name')->paginate(15)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'company_name' => ['required', 'string', 'max:255'],
            'trading_name' => ['nullable', 'string', 'max:255'],
            'registration_number' => [
                'nullable', 'string', 'max:100',
                'unique:companies,registration_number',
            ],
            'company_type' => [
                'required',
                Rule::in(['client', 'staff_supplier']),
            ],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'website' => ['nullable', 'url', 'max:255'],
            'address_line_1' => ['nullable', 'string', 'max:255'],
            'address_line_2' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:100'],
            'county' => ['nullable', 'string', 'max:100'],
            'postcode' => ['nullable', 'string', 'max:20'],
            'country' => ['sometimes', 'string', 'max:100'],
            'status' => [
                'sometimes',
                Rule::in(['active', 'inactive']),
            ],
            'notes' => ['nullable', 'string'],
        ]);

        $company = Company::create($validated);

        return response()->json([
            'message' => 'Company created successfully.',
            'company' => $company,
        ], 201);
    }

    public function show(Company $company)
    {
        $company->load([
            'contacts',
            'contracts',
        ])->loadCount(['sites', 'staff']);

        return response()->json([
            'company' => $company,
        ]);
    }

    public function update(Request $request, Company $company)
    {
        $validated = $request->validate([
            'company_name' => ['sometimes', 'required', 'string', 'max:255'],
            'trading_name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'registration_number' => [
                'sometimes',
                'nullable',
                'string',
                'max:100',
                Rule::unique('companies', 'registration_number')
                    ->ignore($company->id),
            ],
            'company_type' => [
                'sometimes',
                Rule::in(['client', 'staff_supplier']),
            ],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'website' => ['sometimes', 'nullable', 'url', 'max:255'],
            'address_line_1' => ['sometimes', 'nullable', 'string', 'max:255'],
            'address_line_2' => ['sometimes', 'nullable', 'string', 'max:255'],
            'city' => ['sometimes', 'nullable', 'string', 'max:100'],
            'county' => ['sometimes', 'nullable', 'string', 'max:100'],
            'postcode' => ['sometimes', 'nullable', 'string', 'max:20'],
            'country' => ['sometimes', 'string', 'max:100'],
            'status' => [
                'sometimes',
                Rule::in(['active', 'inactive']),
            ],
            'notes' => ['sometimes', 'nullable', 'string'],
        ]);

        $company->update($validated);

        return response()->json([
            'message' => 'Company updated successfully.',
            'company' => $company->fresh(),
        ]);
    }

    public function destroy(Company $company)
    {
        $company->update([
            'status' => 'inactive',
        ]);

        return response()->json([
            'message' => 'Company deactivated successfully.',
            'company' => $company->fresh(),
        ]);
    }
}
