<?php

namespace App\Console\Commands;

use App\Models\AttendanceRecord;
use App\Models\ShiftAssignment;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class MarkAbsentAttendance extends Command
{
    protected $signature = 'attendance:mark-absences';

    protected $description = 'Mark staff absent one hour after shift start if they have not checked in or notified admin';

    public function handle(): int
    {
        $cutoff = now()->subHour();

        ShiftAssignment::query()
            ->whereIn('status', ['assigned', 'accepted'])
            ->whereHas('shift', function ($query) use ($cutoff) {
                $query->where('start_at', '<=', $cutoff);
            })
            ->select('id')
            ->chunkById(100, function ($assignments) {
                foreach ($assignments as $assignment) {
                    DB::transaction(function () use ($assignment) {
                        $lockedAssignment = ShiftAssignment::whereKey($assignment->id)
                            ->lockForUpdate()
                            ->first();

                        if (!$lockedAssignment || !in_array(
                            $lockedAssignment->status,
                            ['assigned', 'accepted'],
                            true
                        )) {
                            return;
                        }

                        $shift = $lockedAssignment->shift;

                        if (!$shift || $shift->start_at->copy()->addHour()->isFuture()) {
                            return;
                        }

                        $record = AttendanceRecord::where(
                            'shift_assignment_id',
                            $lockedAssignment->id
                        )->lockForUpdate()->first();

                        if ($record && $record->check_in_at) {
                            return;
                        }

                        // A notification pauses automatic absence until an admin decides.
                        if ($record && $record->late_notified_at) {
                            return;
                        }

                        // Failed GPS attempts require manual review, not automatic absence.
                        if ($record && $record->verifications()
                            ->where('event_type', 'check_in')
                            ->where('result', 'failed')
                            ->exists()) {
                            $record->attendance_status = 'review';
                            $record->save();
                            return;
                        }

                        if (!$record) {
                            $record = new AttendanceRecord();
                            $record->shift_assignment_id = $lockedAssignment->id;
                        }

                        $record->status = 'absent';
                        $record->attendance_status = 'absent';
                        $record->late_minutes = null;
                        $record->absence_marked_at = now();
                        $record->save();

                        // Retain the original assignment and attendance history.
                        // Releasing its active status allows a replacement assignment.
                        $lockedAssignment->status = 'absent';
                        $lockedAssignment->save();
                    });
                }
            });

        $this->info('60-minute absence check completed.');

        return self::SUCCESS;
    }
}
