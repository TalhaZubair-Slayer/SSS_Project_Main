<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AttendanceRecord;
use App\Models\Site;
use App\Models\Shift;
use App\Models\ShiftAssignment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AttendanceController extends Controller
{
    private function checkScope(Site $site, Shift $shift, ShiftAssignment $assignment): void
    {
        abort_unless(
            (int) $shift->site_id === (int) $site->id &&
            (int) $assignment->shift_id === (int) $shift->id,
            404
        );
    }

    private function checkAssignmentStatus(ShiftAssignment $assignment): void
    {
        abort_unless(
            in_array($assignment->status, ['assigned', 'accepted'], true),
            422,
            'This assignment is not eligible for attendance.'
        );
    }

    private function locationResult(Site $site, array $data): array
    {
        $hasGps = isset($data['latitude'], $data['longitude']);

        if (
            !$hasGps ||
            $site->latitude === null ||
            $site->longitude === null ||
            !$site->geofence_radius
        ) {
            return [
                'result' => 'review',
                'method' => $hasGps ? 'gps' : 'manual',
                'distance' => null,
                'radius' => $site->geofence_radius,
                'details' => [
                    'reason' => !$hasGps
                        ? 'GPS coordinates were not supplied.'
                        : 'Site GPS coordinates or geofence radius are not configured.',
                    'latitude' => $data['latitude'] ?? null,
                    'longitude' => $data['longitude'] ?? null,
                ],
            ];
        }

        $earthRadius = 6371000;

        $lat1 = deg2rad((float) $site->latitude);
        $lat2 = deg2rad((float) $data['latitude']);
        $deltaLat = deg2rad((float) $data['latitude'] - (float) $site->latitude);
        $deltaLon = deg2rad((float) $data['longitude'] - (float) $site->longitude);

        $a = sin($deltaLat / 2) ** 2
            + cos($lat1) * cos($lat2) * sin($deltaLon / 2) ** 2;

        $distance = 2 * $earthRadius * atan2(sqrt($a), sqrt(1 - $a));
        $distance = round($distance, 2);

        return [
            'result' => $distance <= (int) $site->geofence_radius ? 'passed' : 'failed',
            'method' => 'geofence',
            'distance' => $distance,
            'radius' => $site->geofence_radius,
            'details' => [
                'staff_latitude' => (float) $data['latitude'],
                'staff_longitude' => (float) $data['longitude'],
                'site_latitude' => (float) $site->latitude,
                'site_longitude' => (float) $site->longitude,
                'accuracy' => $data['accuracy'] ?? null,
            ],
        ];
    }

    public function index(Request $request)
    {
        $query = AttendanceRecord::with([
            'shiftAssignment.staff',
            'shiftAssignment.shift.site',
            'recorder',
            'lateNotifier',
            'verifications',
        ]);

        if ($request->filled('site_id')) {
            $query->whereHas('shiftAssignment.shift', function ($q) use ($request) {
                $q->where('site_id', $request->integer('site_id'));
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('attendance_status')) {
            $query->where('attendance_status', $request->input('attendance_status'));
        }

        if ($request->filled('from')) {
            $query->whereDate('check_in_at', '>=', $request->input('from'));
        }

        if ($request->filled('to')) {
            $query->whereDate('check_in_at', '<=', $request->input('to'));
        }

        $records = $query->latest()->get();

        $pendingQuery = ShiftAssignment::with([
            'staff',
            'shift.site',
        ])
            ->whereIn('status', ['assigned', 'accepted'])
            ->whereDoesntHave('attendanceRecord')
            ->whereHas('shift', function ($q) {
                $q->where('start_at', '>=', now()->subHours(1));
            });

        if ($request->filled('site_id')) {
            $pendingQuery->whereHas('shift', function ($q) use ($request) {
                $q->where('site_id', $request->integer('site_id'));
            });
        }

        $pending = $pendingQuery->get()->map(function ($assignment) {
            return [
                'id' => 'pending-' . $assignment->id,
                'shift_assignment_id' => $assignment->id,
                'shift_assignment' => $assignment->toArray(),
                'status' => 'pending',
                'attendance_status' => 'pending',
                'check_in_at' => null,
                'check_out_at' => null,
                'late_minutes' => null,
                'late_notified_at' => null,
                'verifications' => [],
                'is_pending_check_in' => true,
            ];
        });

        return response()->json([
            'data' => $records->concat($pending)->values(),
        ]);
    }

    public function show(Site $site, Shift $shift, ShiftAssignment $assignment)
    {
        $this->checkScope($site, $shift, $assignment);

        $record = AttendanceRecord::with([
            'shiftAssignment.staff',
            'shiftAssignment.shift.site',
            'recorder',
            'lateNotifier',
            'verifications',
        ])->where('shift_assignment_id', $assignment->id)->firstOrFail();

        return response()->json(['data' => $record]);
    }

    public function recordLateNotification(
        Request $request,
        Site $site,
        Shift $shift,
        ShiftAssignment $assignment
    ) {
        $this->checkScope($site, $shift, $assignment);

        $validated = $request->validate([
            'expected_arrival_at' => ['nullable', 'date'],
            'reason' => ['required', 'string', 'max:2000'],
        ]);

        return DB::transaction(function () use ($assignment, $validated, $request) {
            $lockedAssignment = ShiftAssignment::whereKey($assignment->id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->checkAssignmentStatus($lockedAssignment);

            $record = AttendanceRecord::where(
                'shift_assignment_id',
                $lockedAssignment->id
            )->lockForUpdate()->first();

            if ($record && $record->check_in_at) {
                return response()->json([
                    'message' => 'Staff has already checked in. The actual arrival time is recorded.',
                ], 409);
            }

            if (!$record) {
                $record = new AttendanceRecord();
                $record->shift_assignment_id = $lockedAssignment->id;
            }

            $record->recorded_by = $request->user()->id;
            $record->attendance_status = 'late_notified';
            $record->late_notified_at = now();
            $record->late_notified_by = $request->user()->id;
            $record->expected_arrival_at = $validated['expected_arrival_at'] ?? null;
            $record->late_notification_reason = $validated['reason'];
            $record->save();

            return response()->json([
                'message' => 'Late notification recorded. Automatic absence is paused for this assignment.',
                'data' => $record->load(['shiftAssignment.staff', 'lateNotifier']),
            ], 201);
        });
    }


    public function markAbsent(
        Request $request,
        Site $site,
        Shift $shift,
        ShiftAssignment $assignment
    ) {
        $this->checkScope($site, $shift, $assignment);

        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:2000'],
        ]);

        return DB::transaction(function () use ($assignment, $request, $validated) {
            $lockedAssignment = ShiftAssignment::whereKey($assignment->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (!in_array($lockedAssignment->status, ['assigned', 'accepted', 'absent'], true)) {
                return response()->json(['message' => 'This assignment cannot be marked absent.'], 409);
            }

            $record = AttendanceRecord::where(
                'shift_assignment_id',
                $lockedAssignment->id
            )->lockForUpdate()->first();

            if ($record && $record->check_in_at) {
                return response()->json(['message' => 'Staff has already checked in.'], 409);
            }

            if (!$record) {
                $record = new AttendanceRecord();
                $record->shift_assignment_id = $lockedAssignment->id;
            }

            $record->recorded_by = $request->user()->id;
            $record->status = 'absent';
            $record->attendance_status = 'absent';
            $record->late_minutes = null;
            $record->absence_marked_at = $record->absence_marked_at ?? now();

            if (!empty($validated['reason'])) {
                $record->notes = trim(($record->notes ? $record->notes . "\n" : '') . $validated['reason']);
            }

            $record->save();

            $lockedAssignment->status = 'absent';
            $lockedAssignment->save();

            return response()->json([
                'message' => 'Staff marked absent. The original attendance history has been preserved. You can now assign a replacement.',
                'data' => $record->load(['shiftAssignment.staff', 'lateNotifier']),
            ]);
        });
    }

    public function checkIn(Request $request, Site $site, Shift $shift, ShiftAssignment $assignment)
    {
        $this->checkScope($site, $shift, $assignment);

        $validated = $request->validate([
            'latitude' => 'nullable|required_with:longitude|numeric|between:-90,90',
            'longitude' => 'nullable|required_with:latitude|numeric|between:-180,180',
            'accuracy' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string|max:5000',
        ]);

        return DB::transaction(function () use ($site, $assignment, $validated, $request) {
            $lockedAssignment = ShiftAssignment::whereKey($assignment->id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->checkAssignmentStatus($lockedAssignment);

            $record = AttendanceRecord::where(
                'shift_assignment_id',
                $lockedAssignment->id
            )->lockForUpdate()->first();

            if ($record && $record->check_in_at) {
                return response()->json([
                    'message' => 'This assignment has already been checked in.',
                ], 409);
            }

            $location = $this->locationResult($site, $validated);
            $now = now();
            $shift = $lockedAssignment->shift;

            if (!$record) {
                $record = new AttendanceRecord();
                $record->shift_assignment_id = $lockedAssignment->id;
            }

            $record->recorded_by = $request->user()->id;
            $record->status = $location['result'] === 'passed' ? 'present' : 'review';

            if ($location['result'] !== 'failed') {
                $record->check_in_at = $now;

                $isLate = $now->greaterThan($shift->start_at);
                $record->attendance_status = $isLate ? 'late' : 'on_time';
                $record->late_minutes = $isLate
                    ? (int) ceil($shift->start_at->diffInSeconds($now) / 60)
                    : 0;
            } else {
                $record->attendance_status = 'review';
            }

            $record->check_in_latitude = $validated['latitude'] ?? null;
            $record->check_in_longitude = $validated['longitude'] ?? null;
            $record->check_in_accuracy = $validated['accuracy'] ?? null;
            $record->check_in_source = $location['method'];
            $record->notes = $validated['notes'] ?? $record->notes;
            $record->save();

            $record->verifications()->create([
                'event_type' => 'check_in',
                'verification_method' => $location['method'],
                'result' => $location['result'],
                'distance_from_site' => $location['distance'],
                'geofence_radius' => $location['radius'],
                'verified_at' => $now,
                'details' => $location['details'],
                'notes' => $location['result'] === 'failed'
                    ? 'Check-in rejected: staff is outside the site geofence.'
                    : null,
            ]);

            $record->load([
                'shiftAssignment.staff',
                'shiftAssignment.shift.site',
                'verifications',
            ]);

            if ($location['result'] === 'failed') {
                return response()->json([
                    'message' => 'Check-in rejected because the staff member is outside the site geofence.',
                    'data' => $record,
                ], 422);
            }

            return response()->json([
                'message' => $location['result'] === 'passed'
                    ? 'Check-in recorded and geofence verified.'
                    : 'Check-in recorded but location requires review.',
                'data' => $record,
            ], 201);
        });
    }

    public function checkOut(Request $request, Site $site, Shift $shift, ShiftAssignment $assignment)
    {
        $this->checkScope($site, $shift, $assignment);

        $validated = $request->validate([
            'latitude' => 'nullable|required_with:longitude|numeric|between:-90,90',
            'longitude' => 'nullable|required_with:latitude|numeric|between:-180,180',
            'accuracy' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string|max:5000',
        ]);

        return DB::transaction(function () use ($site, $assignment, $validated, $request) {
            $lockedAssignment = ShiftAssignment::whereKey($assignment->id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->checkAssignmentStatus($lockedAssignment);

            $record = AttendanceRecord::where(
                'shift_assignment_id',
                $lockedAssignment->id
            )->lockForUpdate()->first();

            if (!$record || !$record->check_in_at) {
                return response()->json([
                    'message' => 'A successful check-in is required before check-out.',
                ], 409);
            }

            if ($record->check_out_at) {
                return response()->json([
                    'message' => 'This assignment has already been checked out.',
                ], 409);
            }

            $location = $this->locationResult($site, $validated);
            $now = now();

            $record->recorded_by = $request->user()->id;
            $record->check_out_at = $now;
            $record->check_out_latitude = $validated['latitude'] ?? null;
            $record->check_out_longitude = $validated['longitude'] ?? null;
            $record->check_out_accuracy = $validated['accuracy'] ?? null;
            $record->check_out_source = $location['method'];

            if ($location['result'] !== 'passed') {
                $record->status = 'review';
            }

            if (!empty($validated['notes'])) {
                $record->notes = $validated['notes'];
            }

            $record->save();

            $record->verifications()->create([
                'event_type' => 'check_out',
                'verification_method' => $location['method'],
                'result' => $location['result'],
                'distance_from_site' => $location['distance'],
                'geofence_radius' => $location['radius'],
                'verified_at' => $now,
                'details' => $location['details'],
                'notes' => $location['result'] === 'failed'
                    ? 'Check-out location is outside the site geofence.'
                    : null,
            ]);

            $record->load([
                'shiftAssignment.staff',
                'shiftAssignment.shift.site',
                'verifications',
            ]);

            return response()->json([
                'message' => $location['result'] === 'passed'
                    ? 'Check-out recorded and geofence verified.'
                    : 'Check-out recorded; location requires review.',
                'data' => $record,
            ]);
        });
    }
}
