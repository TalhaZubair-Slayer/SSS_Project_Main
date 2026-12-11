<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AttendanceVerification extends Model
{
    protected $fillable = [
        'attendance_record_id',
        'event_type',
        'verification_method',
        'result',
        'distance_from_site',
        'geofence_radius',
        'verified_at',
        'details',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'distance_from_site' => 'decimal:2',
            'geofence_radius' => 'integer',
            'verified_at' => 'datetime',
            'details' => 'array',
        ];
    }

    public function attendanceRecord(): BelongsTo
    {
        return $this->belongsTo(AttendanceRecord::class);
    }
}
