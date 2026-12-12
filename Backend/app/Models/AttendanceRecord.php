<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AttendanceRecord extends Model
{
    protected $fillable = [
        'shift_assignment_id',
        'recorded_by',
        'status',
        'attendance_status',
        'late_minutes',
        'absence_marked_at',
        'late_notified_at',
        'late_notified_by',
        'expected_arrival_at',
        'late_notification_reason',
        'check_in_at',
        'check_in_latitude',
        'check_in_longitude',
        'check_in_accuracy',
        'check_out_at',
        'check_out_latitude',
        'check_out_longitude',
        'check_out_accuracy',
        'check_in_source',
        'check_out_source',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'check_in_at' => 'datetime',
            'check_out_at' => 'datetime',
            'absence_marked_at' => 'datetime',
            'late_notified_at' => 'datetime',
            'expected_arrival_at' => 'datetime',
            'check_in_latitude' => 'decimal:7',
            'check_in_longitude' => 'decimal:7',
            'check_in_accuracy' => 'decimal:2',
            'check_out_latitude' => 'decimal:7',
            'check_out_longitude' => 'decimal:7',
            'check_out_accuracy' => 'decimal:2',
        ];
    }

    public function shiftAssignment(): BelongsTo
    {
        return $this->belongsTo(ShiftAssignment::class);
    }

    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }

    public function verifications(): HasMany
    {
        return $this->hasMany(AttendanceVerification::class);
    }

    public function lateNotifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'late_notified_by');
    }
}
