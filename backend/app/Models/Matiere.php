<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Matiere extends Model
{
    use HasFactory;

    protected $fillable = [
        'nom',
        'description',
        'icone',
        'couleur',
        'niveau_min',
        'niveau_max',
    ];

    // Relations
    public function cours()
    {
        return $this->hasMany(Cours::class);
    }

    public function tuteurs()
    {
        return $this->belongsToMany(Tuteur::class, 'specialites_tuteurs')
                    ->withPivot('tarif_horaire', 'niveau_expertise')
                    ->withTimestamps();
    }

    // Scopes
    public function scopePopulaires($query)
    {
        return $query->withCount('cours')
                    ->orderBy('cours_count', 'desc');
    }
}


