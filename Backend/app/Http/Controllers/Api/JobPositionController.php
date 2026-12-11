<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobPosition;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class JobPositionController extends Controller
{
    public function index(Request $request)
    {
        $query = JobPosition::query();

        if ($request->filled('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        return response()->json(
            $query->orderBy('name')->paginate(15)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:job_positions,name'],
            'description' => ['nullable', 'string'],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
        ]);

        $jobPosition = JobPosition::create($validated);

        return response()->json([
            'message' => 'Job position created successfully.',
            'job_position' => $jobPosition,
        ], 201);
    }

    public function show(JobPosition $jobPosition)
    {
        return response()->json([
            'job_position' => $jobPosition,
        ]);
    }

    public function update(Request $request, JobPosition $jobPosition)
    {
        $validated = $request->validate([
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('job_positions', 'name')->ignore($jobPosition->id),
            ],
            'description' => ['sometimes', 'nullable', 'string'],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
        ]);

        $jobPosition->update($validated);

        return response()->json([
            'message' => 'Job position updated successfully.',
            'job_position' => $jobPosition->fresh(),
        ]);
    }

    public function destroy(JobPosition $jobPosition)
    {
        $jobPosition->update([
            'status' => 'inactive',
        ]);

        return response()->json([
            'message' => 'Job position deactivated successfully.',
            'job_position' => $jobPosition->fresh(),
        ]);
    }
}
