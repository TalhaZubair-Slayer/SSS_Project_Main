<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SiteContact extends Model
{
    protected $fillable = [
        'site_id',
        'first_name',
        'last_name',
        'job_title',
        'phone',
        'email',
        'notes',
    ];

    public function site(): BelongsTo
    {
        return $this->belongsTo(Site::class);
    }
}
