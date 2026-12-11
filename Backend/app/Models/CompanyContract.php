<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CompanyContract extends Model
{
    protected $fillable = [
        'company_id',
        'contract_reference',
        'contract_type',
        'signed_date',
        'start_date',
        'end_date',
        'status',
        'document_path',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'signed_date' => 'date',
            'start_date' => 'date',
            'end_date' => 'date',
        ];
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }
}
