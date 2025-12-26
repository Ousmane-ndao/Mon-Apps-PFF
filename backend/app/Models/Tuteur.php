<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Tuteur extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'presentation',
        'experience',
        'diplomes',
        'langues_enseignees',
        'niveaux_acceptes',
        'tarif_horaire_min',
        'tarif_horaire_max',
        'evaluation_moyenne',
        'nombre_evaluations',
        'nombre_sessions_total',
        'revenus_total',
        'statut',
        'verifie',
        // Informations personnelles détaillées
        'date_naissance',
        'adresse',
        'ville',
        'pays',
        'code_postal',
        'numero_cni',
        'profession',
        'formation_academique',
        'competences_techniques',
        // Fichiers
        'cv_url',
        'cv_nom_fichier',
        'piece_identite_url',
        'piece_identite_nom_fichier',
        // Statut de validation
        'statut_validation',
        'commentaire_validation',
        'date_validation',
    ];

    protected $casts = [
        'diplomes' => 'array',
        'langues_enseignees' => 'array',
        'niveaux_acceptes' => 'array',
        'tarif_horaire_min' => 'decimal:2',
        'tarif_horaire_max' => 'decimal:2',
        'evaluation_moyenne' => 'decimal:2',
        'revenus_total' => 'decimal:2',
        'verifie' => 'boolean',
        'date_naissance' => 'date',
        'date_validation' => 'datetime',
    ];

    // Relations
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function cours()
    {
        return $this->hasMany(Cours::class);
    }

    public function sessions()
    {
        return $this->hasMany(Session::class);
    }

    public function specialites()
    {
        return $this->belongsToMany(Matiere::class, 'specialites_tuteurs')
                    ->withPivot('tarif_horaire', 'niveau_expertise')
                    ->withTimestamps();
    }

    public function disponibilites()
    {
        return $this->hasMany(Disponibilite::class);
    }

    // Scopes
    public function scopeActifs($query)
    {
        return $query->where('statut', 'actif');
    }

    public function scopeVerifies($query)
    {
        return $query->where('verifie', true);
    }

    public function scopeParMatiere($query, $matiere)
    {
        return $query->whereHas('specialites', function ($q) use ($matiere) {
            $q->where('nom', $matiere);
        });
    }

    // Méthodes utilitaires
    public function calculerRevenusMois($mois = null)
    {
        $mois = $mois ?? now()->month;
        return $this->sessions()
                    ->where('statut', 'terminee')
                    ->whereMonth('date_heure_debut', $mois)
                    ->sum('prix');
    }

    public function mettreAJourStatistiques()
    {
        $this->update([
            'nombre_sessions_total' => $this->sessions()->where('statut', 'terminee')->count(),
            'revenus_total' => $this->sessions()->where('statut', 'terminee')->sum('prix'),
            'evaluation_moyenne' => $this->user->evaluationsRecues()->avg('note_globale') ?? 0,
            'nombre_evaluations' => $this->user->evaluationsRecues()->count(),
        ]);
    }
}