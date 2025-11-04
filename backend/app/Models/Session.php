<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;

class Session extends Model
{
    use HasFactory;

    protected $fillable = [
        'tuteur_id',
        'eleve_id',
        'cours_id',
        'titre',
        'description',
        'date_heure_debut',
        'date_heure_fin',
        'duree_minutes',
        'statut',
        'prix',
        'lien_videoconference',
        'notes_tuteur',
        'notes_eleve',
        'enregistrement_url',
    ];

    protected $casts = [
        'date_heure_debut' => 'datetime',
        'date_heure_fin' => 'datetime',
        'prix' => 'decimal:2',
    ];

    // Relations
    public function tuteur()
    {
        return $this->belongsTo(Tuteur::class);
    }

    public function eleve()
    {
        return $this->belongsTo(Eleve::class);
    }

    public function cours()
    {
        return $this->belongsTo(Cours::class);
    }

    public function evaluation()
    {
        return $this->hasOne(Evaluation::class);
    }

    public function ressources()
    {
        return $this->hasMany(Ressource::class);
    }

    // Scopes
    public function scopeAVenir($query)
    {
        return $query->where('date_heure_debut', '>', now());
    }

    public function scopeTerminees($query)
    {
        return $query->where('statut', 'terminee');
    }

    public function scopeParTuteur($query, $tuteurId)
    {
        return $query->where('tuteur_id', $tuteurId);
    }

    public function scopeParEleve($query, $eleveId)
    {
        return $query->where('eleve_id', $eleveId);
    }

    // Accessors
    public function getDureeFormateeAttribute()
    {
        $heures = intval($this->duree_minutes / 60);
        $minutes = $this->duree_minutes % 60;
        
        if ($heures > 0) {
            return $heures . 'h' . ($minutes > 0 ? $minutes . 'min' : '');
        }
        return $minutes . 'min';
    }

    public function getStatutFormatAttribute()
    {
        return match($this->statut) {
            'programmee' => 'Programmée',
            'en_cours' => 'En cours',
            'terminee' => 'Terminée',
            'annulee' => 'Annulée',
            'reportee' => 'Reportée',
            default => $this->statut
        };
    }

    // Méthodes utilitaires
    public function peutEtreModifiee()
    {
        return in_array($this->statut, ['programmee']) && 
               $this->date_heure_debut > now()->addHours(2);
    }

    public function peutEtreAnnulee()
    {
        return in_array($this->statut, ['programmee']) && 
               $this->date_heure_debut > now()->addHours(24);
    }

    public function marquerCommeTerminee()
    {
        $this->update([
            'statut' => 'terminee',
            'date_heure_fin' => now()
        ]);

        // Mettre à jour les statistiques
        $this->tuteur->mettreAJourStatistiques();
    }
}