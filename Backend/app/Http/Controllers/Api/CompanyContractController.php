<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\CompanyContract;
use Illuminate\Http\Request;

class CompanyContractController extends Controller
{
    public function index(Company $company)
    {
        return response()->json([
            'company' => $company->company_name,
            'contracts' => $company->contracts()
                ->latest()
                ->paginate(15),
        ]);
    }

    public function store(Request $request, Company $company)
    {
        $validated = $request->validate([
            'contract_reference' => ['required', 'string', 'max:100'],
            'contract_type' => ['required', 'string', 'max:100'],
            'signed_date' => ['nullable', 'date'],
            'start_date' => ['required', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'status' => ['required', 'in:draft,active,expired,terminated'],
            'document_path' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
        ]);

        $contract = $company->contracts()->create($validated);

        return response()->json([
            'message' => 'Company contract created successfully.',
            'contract' => $contract,
        ], 201);
    }

    public function show(Company $company, CompanyContract $contract)
    {
        abort_unless($contract->company_id === $company->id, 404);

        return response()->json([
            'contract' => $contract,
        ]);
    }

    public function update(
        Request $request,
        Company $company,
        CompanyContract $contract
    ) {
        abort_unless($contract->company_id === $company->id, 404);

        $validated = $request->validate([
            'contract_reference' => ['sometimes', 'required', 'string', 'max:100'],
            'contract_type' => ['sometimes', 'required', 'string', 'max:100'],
            'signed_date' => ['sometimes', 'nullable', 'date'],
            'start_date' => ['sometimes', 'required', 'date'],
            'end_date' => ['sometimes', 'nullable', 'date', 'after_or_equal:start_date'],
            'status' => ['sometimes', 'required', 'in:draft,active,expired,terminated'],
            'document_path' => ['sometimes', 'nullable', 'string', 'max:255'],
            'notes' => ['sometimes', 'nullable', 'string'],
        ]);

        $contract->update($validated);

        return response()->json([
            'message' => 'Company contract updated successfully.',
            'contract' => $contract->fresh(),
        ]);
    }

    public function destroy(Company $company, CompanyContract $contract)
    {
        abort_unless($contract->company_id === $company->id, 404);

        $contract->delete();

        return response()->json([
            'message' => 'Company contract deleted successfully.',
        ]);
    }
}

