<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\Site;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SiteController extends Controller
{
    public function index()
    {
        $sites = Site::with('client:id,company_name,company_type')
            ->latest()
            ->paginate(15);

        return response()->json($sites);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'site_code' => ['required', 'string', 'max:255', 'unique:sites,site_code'],
            'site_name' => ['required', 'string', 'max:255'],
            'client_company_id' => [
                'required',
                'integer',
                Rule::exists('companies', 'id')->where('company_type', 'client'),
            ],
            'address_line_1' => ['required', 'string', 'max:255'],
            'address_line_2' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:255'],
            'county' => ['nullable', 'string', 'max:255'],
            'postcode' => ['nullable', 'string', 'max:20'],
            'country' => ['sometimes', 'required', 'string', 'max:255'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'geofence_radius' => ['sometimes', 'required', 'integer', 'min:1', 'max:10000'],
            'status' => ['sometimes', 'required', Rule::in(['active', 'inactive'])],
            'site_instructions' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
        ]);

        $site = Site::create($validated);

        return response()->json([
            'message' => 'Site created successfully.',
            'data' => $site->load('client:id,company_name,company_type'),
        ], 201);
    }

    public function show(Site $site)
    {
        return response()->json([
            'data' => $site->load([
                'client:id,company_name,company_type',
                'contacts',
            ]),
        ]);
    }

    public function update(Request $request, Site $site)
    {
        $validated = $request->validate([
            'site_code' => [
                'sometimes', 'required', 'string', 'max:255',
                Rule::unique('sites', 'site_code')->ignore($site->id),
            ],
            'site_name' => ['sometimes', 'required', 'string', 'max:255'],
            'client_company_id' => [
                'sometimes',
                'required',
                'integer',
                Rule::exists('companies', 'id')->where('company_type', 'client'),
            ],
            'address_line_1' => ['sometimes', 'required', 'string', 'max:255'],
            'address_line_2' => ['sometimes', 'nullable', 'string', 'max:255'],
            'city' => ['sometimes', 'nullable', 'string', 'max:255'],
            'county' => ['sometimes', 'nullable', 'string', 'max:255'],
            'postcode' => ['sometimes', 'nullable', 'string', 'max:20'],
            'country' => ['sometimes', 'required', 'string', 'max:255'],
            'latitude' => ['sometimes', 'nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['sometimes', 'nullable', 'numeric', 'between:-180,180'],
            'geofence_radius' => ['sometimes', 'required', 'integer', 'min:1', 'max:10000'],
            'status' => ['sometimes', 'required', Rule::in(['active', 'inactive'])],
            'site_instructions' => ['sometimes', 'nullable', 'string'],
            'notes' => ['sometimes', 'nullable', 'string'],
        ]);

        $site->update($validated);

        return response()->json([
            'message' => 'Site updated successfully.',
            'data' => $site->fresh()->load('client:id,company_name,company_type'),
        ]);
    }

    public function destroy(Site $site)
    {
        if (
            $site->contacts()->exists() ||
            $site->shifts()->exists() ||
            $site->staffRestrictions()->exists()
        ) {
            return response()->json([
                'message' => 'This site cannot be deleted because it has linked contacts, shifts or staff restrictions.',
            ], 409);
        }

        $site->delete();

        return response()->json([
            'message' => 'Site deleted successfully.',
        ]);
    }
}
