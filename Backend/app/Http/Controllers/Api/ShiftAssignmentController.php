<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Site;
use App\Models\Shift;
use App\Models\Staff;
use App\Models\ShiftAssignment;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ShiftAssignmentController extends Controller
{
    private function getShift(Site $site, Shift $shift): Shift
    {
        return $site->shifts()->findOrFail($shift->id);
    }

    private function eligibilityError(Staff $staff, Shift $shift): ?string
    {
        if ($staff->employment_status !== 'active') {
            return 'Only active staff members can be assigned.';
        }

        if (
            $shift->job_position_id &&
            (int) $staff->job_position_id !== (int) $shift->job_position_id
        ) {
            return 'The staff member does not have the required job position.';
        }

        $date = Carbon::parse($shift->start_at)->toDateString();
        $start = Carbon::parse($shift->start_at);
        $end = Carbon::parse($shift->end_at);
        $weekday = $start->dayOfWeekIso;

        $restricted = $staff->siteRestrictions()
            ->where('site_id', $shift->site_id)
            ->where('restriction_type', 'restricted')
            ->where(function ($q) use ($date) {
                $q->whereNull('effective_from')
                    ->orWhereDate('effective_from', '<=', $date);
            })
            ->where(function ($q) use ($date) {
                $q->whereNull('effective_until')
                    ->orWhereDate('effective_until', '>=', $date);
            })
            ->exists();

        if ($restricted) {
            return 'This staff member is restricted from working at this site.';
        }

        $availability = $staff->availabilities()
            ->where('day_of_week', $weekday)
            ->where(function ($q) use ($date) {
                $q->whereNull('effective_from')
                    ->orWhereDate('effective_from', '<=', $date);
            })
            ->where(function ($q) use ($date) {
                $q->whereNull('effective_until')
                    ->orWhereDate('effective_until', '>=', $date);
            })
            ->get();

        if ($availability->isNotEmpty()) {
            $fits = $availability->contains(function ($slot) use ($start, $end) {
                return $slot->is_available
                    && $slot->start_time <= $start->format('H:i:s')
                    && $slot->end_time >= $end->format('H:i:s');
            });

            if (!$fits) {
                return 'The shift does not fit the staff member’s recorded availability.';
            }
        }

        $overlap = ShiftAssignment::where('staff_id', $staff->id)
            ->whereIn('status', ['assigned', 'accepted'])
            ->where('shift_id', '!=', $shift->id)
            ->whereHas('shift', function ($q) use ($start, $end) {
                $q->where('start_at', '<', $end)
                    ->where('end_at', '>', $start)
                    ->whereNotIn('status', ['cancelled']);
            })
            ->exists();

        if ($overlap) {
            return 'This staff member already has an overlapping active shift.';
        }

        return null;
    }

    public function index(Site $site, Shift $shift)
    {
        $shift = $this->getShift($site, $shift);

        return response()->json(
            $shift->assignments()
                ->with(['staff:id,staff_code,first_name,last_name,job_position_id,employment_status', 'assigner:id,name'])
                ->latest()
                ->paginate(15)
        );
    }

    public function store(Request $request, Site $site, Shift $shift)
    {
        $shift = $this->getShift($site, $shift);

        if (in_array($shift->status, ['filled', 'cancelled', 'completed'], true)) {
            return response()->json([
                'message' => 'Assignments cannot be added to this shift status.',
            ], 422);
        }

        $validated = $request->validate([
            'staff_id' => [
                'required',
                'integer',
                Rule::exists('staff', 'id'),
                Rule::unique('shift_assignments', 'staff_id')
                    ->where('shift_id', $shift->id),
            ],
            'notes' => ['nullable', 'string'],
        ]);

        $staff = Staff::findOrFail($validated['staff_id']);

        $error = $this->eligibilityError($staff, $shift);

        if ($error) {
            return response()->json(['message' => $error], 422);
        }

        $activeCount = $shift->assignments()
            ->whereIn('status', ['assigned', 'accepted'])
            ->count();

        if ($activeCount >= $shift->required_staff_count) {
            return response()->json([
                'message' => 'The shift has already reached its required staff capacity.',
            ], 422);
        }

        $assignment = $shift->assignments()->create([
            'staff_id' => $staff->id,
            'assigned_by' => $request->user()->id,
            'status' => 'assigned',
            'assigned_at' => now(),
            'notes' => $validated['notes'] ?? null,
        ]);

        return response()->json([
            'message' => 'Staff member assigned successfully.',
            'data' => $assignment->load([
                'staff:id,staff_code,first_name,last_name,job_position_id,employment_status',
                'assigner:id,name',
            ]),
        ], 201);
    }

    public function show(Site $site, Shift $shift, ShiftAssignment $assignment)
    {
        $shift = $this->getShift($site, $shift);
        $assignment = $shift->assignments()
            ->with(['staff', 'assigner'])
            ->findOrFail($assignment->id);

        return response()->json(['data' => $assignment]);
    }

    public function update(
        Request $request,
        Site $site,
        Shift $shift,
        ShiftAssignment $assignment
    ) {
        $shift = $this->getShift($site, $shift);
        $assignment = $shift->assignments()->findOrFail($assignment->id);

        $validated = $request->validate([
            'status' => [
                'sometimes',
                'required',
                Rule::in(['assigned', 'accepted', 'declined', 'cancelled', 'completed', 'absent']),
            ],
            'notes' => ['sometimes', 'nullable', 'string'],
        ]);

        if (isset($validated['status'])) {
            if (in_array($validated['status'], ['accepted', 'declined'], true)) {
                $validated['responded_at'] = now();
            }

            if ($validated['status'] === 'assigned') {
                $validated['responded_at'] = null;
            }
        }

        $assignment->update($validated);

        return response()->json([
            'message' => 'Assignment updated successfully.',
            'data' => $assignment->fresh()->load(['staff', 'assigner']),
        ]);
    }

    public function destroy(
        Site $site,
        Shift $shift,
        ShiftAssignment $assignment
    ) {
        $shift = $this->getShift($site, $shift);
        $assignment = $shift->assignments()->findOrFail($assignment->id);

        if ($assignment->attendanceRecord()->exists()) {
            return response()->json([
                'message' => 'This assignment has an attendance record and cannot be deleted.',
            ], 409);
        }

        $assignment->delete();

        return response()->json([
            'message' => 'Assignment deleted successfully.',
        ]);
    }
}
