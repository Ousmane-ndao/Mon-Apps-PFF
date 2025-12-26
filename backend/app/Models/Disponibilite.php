<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Disponibilite extends Model
{
    use HasFactory;

    protected $table = 'disponibilites';

    protected $fillable = [
        'tuteur_id',
        'jour_semaine',
        'heure_debut',
        'heure_fin',
        'actif',
    ];

    protected $casts = [
        'actif' => 'boolean',
    ];

    // Relations
    public function tuteur()
    {
        return $this->belongsTo(Tuteur::class);
    }

    // Scopes
    public function scopeActives($query)
    {
        return $query->where('actif', true);
    }

    public function scopeParJour($query, $jour)
    {
        return $query->where('jour_semaine', $jour);
    }

    public function scopePourTuteur($query, $tuteurId)
    {
        return $query->where('tuteur_id', $tuteurId);
    }

    // Méthodes utilitaires
    public function estDisponible($date, $heure): bool
    {
        if (!$this->actif) {
            return false;
        }

        $jourSemaine = strtolower($date->format('l')); // 'monday', 'tuesday', etc.
        $joursFrancais = [
            'monday' => 'lundi',
            'tuesday' => 'mardi',
            'wednesday' => 'mercredi',
            'thursday' => 'jeudi',
            'friday' => 'vendredi',
            'saturday' => 'samedi',
            'sunday' => 'dimanche',
        ];

        if ($joursFrancais[$jourSemaine] !== $this->jour_semaine) {
            return false;
        }

        $heureDebut = \Carbon\Carbon::parse($this->heure_debut)->format('H:i');
        $heureFin = \Carbon\Carbon::parse($this->heure_fin)->format('H:i');
        $heureDemandee = \Carbon\Carbon::parse($heure)->format('H:i');

        return $heureDemandee >= $heureDebut && $heureDemandee <= $heureFin;
    }
}

