<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Cours extends Model
{
    use HasFactory;

    protected $fillable = [
        'tuteur_id',
        'matiere_id',
        'titre',
        'description',
        'duree_minutes',
        'prix',
        'statut',
        'nombre_eleves',
        'evaluation_moyenne',
        'niveaux_cibles',
    ];

    protected $casts = [
        'duree_minutes' => 'integer',
        'prix' => 'decimal:2',
        'evaluation_moyenne' => 'decimal:2',
        'niveaux_cibles' => 'array',
    ];

    // Relations
    public function tuteur()
    {
        return $this->belongsTo(Tuteur::class);
    }

    public function matiere()
    {
        return $this->belongsTo(Matiere::class);
    }

    public function sessions()
    {
        return $this->hasMany(Session::class);
    }

    public function ressources()
    {
        return $this->hasMany(Ressource::class);
    }

    public function lecons()
    {
        return $this->hasMany(Lecon::class)->orderBy('ordre', 'asc');
    }

    public function leconsActives()
    {
        return $this->hasMany(Lecon::class)->where('est_actif', true)->orderBy('ordre', 'asc');
    }

    public function niveauxScolaires()
    {
        return $this->belongsToMany(NiveauScolaire::class, 'cours_niveaux', 'cours_id', 'niveau_scolaire_id')
                    ->withTimestamps();
    }

    // Scopes
    public function scopePublies($query)
    {
        return $query->where('statut', 'publie');
    }

    public function scopeParMatiere($query, $matiereId)
    {
        return $query->where('matiere_id', $matiereId);
    }

    public function scopeParNiveau($query, $niveauId)
    {
        return $query->whereHas('niveauxScolaires', function ($q) use ($niveauId) {
            $q->where('niveaux_scolaires.id', $niveauId);
        });
    }

    // Accessors
    public function getStatutFormateAttribute()
    {
        return match($this->statut) {
            'brouillon' => 'Brouillon',
            'publie' => 'Publié',
            'archive' => 'Archivé',
            default => $this->statut
        };
    }

    public function getDureeFormateeAttribute()
    {
        $heures = intval($this->duree_minutes / 60);
        $minutes = $this->duree_minutes % 60;
        
        if ($heures > 0) {
            return $heures . 'h' . ($minutes > 0 ? $minutes . 'min' : '');
        }
        return $minutes . 'min';
    }
}


