<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Staff;
use App\Models\StaffSiteRestriction;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StaffSiteRestrictionController extends Controller
{
    public function index(Staff $staff)
    {
        $restrictions = $staff->siteRestrictions()
            ->with('site:id,site_code,site_name')
            ->latest()
            ->paginate(15);

        return response()->json($restrictions);
    }

    public function store(Request $request, Staff $staff)
    {
        $validated = $request->validate([
            'site_id' => [
                'required',
                'integer',
                'exists:sites,id',
                Rule::unique('staff_site_restrictions')
                    ->where('staff_id', $staff->id),
            ],
            'restriction_type' => [
                'required',
                Rule::in(['allowed', 'restricted']),
            ],
            'reason' => ['nullable', 'string'],
            'effective_from' => ['nullable', 'date'],
            'effective_until' => [
                'nullable',
                'date',
                'after_or_equal:effective_from',
            ],
        ]);

        $restriction = $staff->siteRestrictions()->create($validated);

        return response()->json([
            'message' => 'Staff site restriction created successfully.',
            'data' => $restriction->load('site:id,site_code,site_name'),
        ], 201);
    }

    public function show(Staff $staff, StaffSiteRestriction $restriction)
    {
        $restriction = $staff->siteRestrictions()
            ->with('site:id,site_code,site_name')
            ->findOrFail($restriction->id);

        return response()->json(['data' => $restriction]);
    }

    public function update(
        Request $request,
        Staff $staff,
        StaffSiteRestriction $restriction
    ) {
        $restriction = $staff->siteRestrictions()
            ->findOrFail($restriction->id);

        $validated = $request->validate([
            'site_id' => [
                'sometimes',
                'required',
                'integer',
                'exists:sites,id',
                Rule::unique('staff_site_restrictions')
                    ->where('staff_id', $staff->id)
                    ->ignore($restriction->id),
            ],
            'restriction_type' => [
                'sometimes',
                'required',
                Rule::in(['allowed', 'restricted']),
            ],
            'reason' => ['sometimes', 'nullable', 'string'],
            'effective_from' => ['sometimes', 'nullable', 'date'],
            'effective_until' => [
                'sometimes',
                'nullable',
                'date',
            ],
        ]);

        $merged = array_merge($restriction->toArray(), $validated);

        if (
            !empty($merged['effective_from']) &&
            !empty($merged['effective_until']) &&
            $merged['effective_until'] < $merged['effective_from']
        ) {
            return response()->json([
                'message' => 'The effective until date must be on or after the effective from date.',
                'errors' => [
                    'effective_until' => [
                        'The effective until date must be on or after the effective from date.',
                    ],
                ],
            ], 422);
        }

        $restriction->update($validated);

        return response()->json([
            'message' => 'Staff site restriction updated successfully.',
            'data' => $restriction->fresh()
                ->load('site:id,site_code,site_name'),
        ]);
    }

    public function destroy(Staff $staff, StaffSiteRestriction $restriction)
    {
        $restriction = $staff->siteRestrictions()
            ->findOrFail($restriction->id);

        $restriction->delete();

        return response()->json([
            'message' => 'Staff site restriction deleted successfully.',
        ]);
    }
}
