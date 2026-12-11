<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Staff extends Model
{
    protected $fillable = [
        'staff_code',
        'user_id',
        'employer_company_id',
        'job_position_id',
        'first_name',
        'middle_name',
        'last_name',
        'known_as',
        'date_of_birth',
        'phone',
        'email',
        'address_line_1',
        'address_line_2',
        'city',
        'county',
        'postcode',
        'country',
        'employment_type',
        'employment_status',
        'start_date',
        'end_date',
        'max_weekly_hours',
        'can_drive',
        'profile_photo_path',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date',
            'start_date' => 'date',
            'end_date' => 'date',
            'max_weekly_hours' => 'decimal:2',
            'can_drive' => 'boolean',
        ];
    }

    // Optional login account
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    // Employer or staff supplier
    public function employer(): BelongsTo
    {
        return $this->belongsTo(Company::class, 'employer_company_id');
    }

    // Job position
    public function jobPosition(): BelongsTo
    {
        return $this->belongsTo(JobPosition::class);
    }

    // Staff documents
    public function documents(): HasMany
    {
        return $this->hasMany(StaffDocument::class);
    }

    // Staff licenses
    public function licenses(): HasMany
    {
        return $this->hasMany(StaffLicense::class);
    }

    // Availability and unavailability
    public function availabilities(): HasMany
    {
        return $this->hasMany(StaffAvailability::class);
    }

    // Site restrictions
    public function siteRestrictions(): HasMany
    {
        return $this->hasMany(StaffSiteRestriction::class);
    }

    // Shift assignments
    public function shiftAssignments(): HasMany
    {
        return $this->hasMany(ShiftAssignment::class);
    }
}
