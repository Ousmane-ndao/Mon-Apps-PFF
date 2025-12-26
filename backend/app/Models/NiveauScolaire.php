<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class NiveauScolaire extends Model
{
    use HasFactory;

    protected $table = 'niveaux_scolaires';

    protected $fillable = [
        'nom',
        'ordre',
        'cycle',
        'description',
        'actif',
    ];

    protected $casts = [
        'ordre' => 'integer',
        'actif' => 'boolean',
    ];

    // Relations
    public function cours()
    {
        return $this->belongsToMany(Cours::class, 'cours_niveaux', 'niveau_scolaire_id', 'cours_id')
                    ->withTimestamps();
    }

    // Scopes
    public function scopeParCycle($query, $cycle)
    {
        return $query->where('cycle', $cycle);
    }

    public function scopeOrdreCroissant($query)
    {
        return $query->orderBy('ordre', 'asc');
    }
}


