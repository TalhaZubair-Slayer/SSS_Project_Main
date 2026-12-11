<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Site extends Model
{
    protected $fillable = [
        'site_code',
        'site_name',
        'client_company_id',
        'address_line_1',
        'address_line_2',
        'city',
        'county',
        'postcode',
        'country',
        'latitude',
        'longitude',
        'geofence_radius',
        'status',
        'site_instructions',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
            'geofence_radius' => 'integer',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Company::class, 'client_company_id');
    }

    public function contacts(): HasMany
    {
        return $this->hasMany(SiteContact::class);
    }

    public function shifts(): HasMany
    {
        return $this->hasMany(Shift::class);
    }

    public function staffRestrictions(): HasMany
    {
        return $this->hasMany(StaffSiteRestriction::class);
    }
}
