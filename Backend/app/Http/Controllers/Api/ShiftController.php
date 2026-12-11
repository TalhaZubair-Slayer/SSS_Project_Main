<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Site;
use App\Models\Shift;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Carbon\Carbon;

class ShiftController extends Controller
{
    public function index(Site $site)
    {
        return response()->json(
            $site->shifts()
                ->with(['site:id,site_name,site_code', 'jobPosition:id,name', 'assignments'])
                ->latest('start_at')
                ->paginate(15)
        );
    }

    public function store(Request $request, Site $site)
    {
        if ($site->status !== 'active') {
            return response()->json([
                'message' => 'Shifts cannot be created for an inactive site.',
            ], 422);
        }

        $validated = $request->validate([
            'job_position_id' => [
                'nullable',
                'integer',
                Rule::exists('job_positions', 'id')->where('status', 'active'),
            ],
            'start_at' => ['required', 'date'],
            'end_at' => ['required', 'date', 'after:start_at'],
            'required_staff_count' => ['sometimes', 'required', 'integer', 'min:1', 'max:1000'],
            'break_minutes' => ['sometimes', 'required', 'integer', 'min:0'],
            'status' => ['sometimes', 'required', Rule::in(['draft', 'open'])],
            'instructions' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
        ]);

        $duration = (strtotime($validated['end_at']) - strtotime($validated['start_at'])) / 60;

        if (($validated['break_minutes'] ?? 0) > $duration) {
            return response()->json([
                'message' => 'Break duration cannot exceed the shift duration.',
            ], 422);
        }

        $validated['created_by'] = $request->user()->id;
        $shift = $site->shifts()->create($validated);

        return response()->json([
            'message' => 'Shift created successfully.',
            'data' => $shift->load([
                'site:id,site_name,site_code',
                'jobPosition:id,name',
                'assignments',
            ]),
        ], 201);
    }

    public function show(Site $site, Shift $shift)
    {
        $shift = $site->shifts()
            ->with(['site:id,site_name,site_code', 'jobPosition:id,name', 'assignments.staff'])
            ->findOrFail($shift->id);

        return response()->json(['data' => $shift]);
    }

    public function update(Request $request, Site $site, Shift $shift)
    {
        $shift = $site->shifts()->findOrFail($shift->id);

        $validated = $request->validate([
            'job_position_id' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('job_positions', 'id')->where('status', 'active'),
            ],
            'start_at' => ['sometimes', 'required', 'date'],
            'end_at' => ['sometimes', 'required', 'date'],
            'required_staff_count' => ['sometimes', 'required', 'integer', 'min:1', 'max:1000'],
            'break_minutes' => ['sometimes', 'required', 'integer', 'min:0'],
            'status' => ['sometimes', 'required', Rule::in(['draft', 'open', 'filled', 'cancelled', 'completed'])],
            'instructions' => ['sometimes', 'nullable', 'string'],
            'notes' => ['sometimes', 'nullable', 'string'],
        ]);

        $start = Carbon::parse($validated['start_at'] ?? $shift->start_at);
        $end = Carbon::parse($validated['end_at'] ?? $shift->end_at);
        $break = $validated['break_minutes'] ?? $shift->break_minutes;

        if ($end->lessThanOrEqualTo($start)) {
            return response()->json([
                'message' => 'End time must be after start time.',
            ], 422);
        }

        $duration = $start->diffInMinutes($end);

        if ($break > $duration) {
            return response()->json([
                'message' => 'Break duration cannot exceed the shift duration.',
            ], 422);
        }

        $assignedCount = $shift->assignments()
            ->whereIn('status', ['assigned', 'accepted'])
            ->count();

        $requiredCount = $validated['required_staff_count'] ?? $shift->required_staff_count;

        if ($requiredCount < $assignedCount) {
            return response()->json([
                'message' => 'Required staff count cannot be lower than the number of active assignments.',
            ], 422);
        }

        if (($validated['status'] ?? null) === 'filled' && $assignedCount < $requiredCount) {
            return response()->json([
                'message' => 'A shift can only be marked filled when enough staff have been assigned.',
            ], 422);
        }

        $shift->update($validated);

        return response()->json([
            'message' => 'Shift updated successfully.',
            'data' => $shift->fresh()->load([
                'site:id,site_name,site_code',
                'jobPosition:id,name',
                'assignments',
            ]),
        ]);
    }

    public function destroy(Site $site, Shift $shift)
    {
        $shift = $site->shifts()->findOrFail($shift->id);

        if ($shift->assignments()->exists()) {
            return response()->json([
                'message' => 'This shift cannot be deleted because it has staff assignments. Cancel it instead.',
            ], 409);
        }

        $shift->delete();

        return response()->json([
            'message' => 'Shift deleted successfully.',
        ]);
    }
}
