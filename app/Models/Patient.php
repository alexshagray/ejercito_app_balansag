<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Patient extends Model
{
    protected $fillable = [
        'first_name',
        'last_name',
        'date_of_birth',
        'gender',
        'phone',
        'address',
        'emergency_contact_name',
        'emergency_contact_phone',
        'medical_notes',
    ];

    protected $casts = [
        'date_of_birth' => 'date',
    ];

    public function reports(): HasMany
    {
        return $this->hasMany(Report::class);
    }

    public function patientCareReports(): HasMany
    {
        return $this->hasMany(PatientCareReport::class);
    }

    public function incidentReports(): HasMany
    {
        return $this->hasMany(IncidentReport::class);
    }

    public function getFullNameAttribute(): string
    {
        return "{$this->first_name} {$this->last_name}";
    }
}
