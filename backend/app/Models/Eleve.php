<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Eleve extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'niveau_etudes',
        'objectifs',
        'matieres_preferees',
        'budget_mensuel',
        'heures_apprentissage_total',
        'sessions_suivies',
        'progression_moyenne',
    ];

    protected $casts = [
        'matieres_preferees' => 'array',
        'budget_mensuel' => 'decimal:2',
        'progression_moyenne' => 'decimal:2',
    ];

    // Relations
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function sessions()
    {
        return $this->hasMany(Session::class);
    }

    public function reservations()
    {
        return $this->hasMany(Reservation::class);
    }

    public function evaluations()
    {
        return $this->hasMany(Evaluation::class, 'evaluateur_id');
    }

    // Scopes
    public function scopeParNiveau($query, $niveau)
    {
        return $query->where('niveau_etudes', $niveau);
    }

    // Accessors
    public function getNiveauEtudesFormateAttribute()
    {
        return $this->niveau_etudes ?? 'Non spécifié';
    }

    // Méthodes utilitaires
    public function mettreAJourStatistiques()
    {
        $this->update([
            'sessions_suivies' => $this->sessions()->where('statut', 'terminee')->count(),
            'heures_apprentissage_total' => $this->sessions()->where('statut', 'terminee')->sum('duree_minutes') / 60,
            'progression_moyenne' => $this->sessions()->where('statut', 'terminee')->avg('prix') ?? 0,
        ]);
    }
}


