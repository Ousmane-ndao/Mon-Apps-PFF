<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\Session;
use App\Models\Paiement;

class Reservation extends Model
{
    use HasFactory;

    protected $table = 'reservations';

    protected $fillable = [
        'eleve_id',
        'tuteur_id',
        'cours_id',
        'date_heure_souhaitee',
        'duree_minutes',
        'statut',
        'prix',
        'notes',
        'date_confirmation',
        'date_annulation',
    ];

    protected $casts = [
        'date_heure_souhaitee' => 'datetime',
        'date_confirmation' => 'datetime',
        'date_annulation' => 'datetime',
        'prix' => 'decimal:2',
    ];

    // Relations
    public function eleve()
    {
        return $this->belongsTo(Eleve::class);
    }

    public function tuteur()
    {
        return $this->belongsTo(Tuteur::class);
    }

    public function cours()
    {
        return $this->belongsTo(Cours::class);
    }

    public function paiements()
    {
        return $this->hasMany(Paiement::class, 'reference_id')
                    ->where('type_paiement', 'session');
    }

    // Scopes
    public function scopeEnAttente($query)
    {
        return $query->where('statut', 'en_attente');
    }

    public function scopeConfirmees($query)
    {
        return $query->where('statut', 'confirmee');
    }

    public function scopeAnnulees($query)
    {
        return $query->where('statut', 'annulee');
    }

    // Accessors
    public function getStatutFormateAttribute()
    {
        return match($this->statut) {
            'en_attente' => 'En attente',
            'confirmee' => 'Confirmée',
            'annulee' => 'Annulée',
            'expiree' => 'Expirée',
            default => $this->statut
        };
    }

    // Méthodes utilitaires
    public function peutEtreConfirmee(): bool
    {
        return $this->statut === 'en_attente' && 
               $this->date_heure_souhaitee > now();
    }

    public function peutEtreAnnulee(): bool
    {
        return in_array($this->statut, ['en_attente', 'confirmee']) &&
               $this->date_heure_souhaitee > now()->addHours(24);
    }

    public function confirmer(): Session
    {
        $this->update([
            'statut' => 'confirmee',
            'date_confirmation' => now()
        ]);

        // Créer automatiquement une session lors de la confirmation
        $dateFin = clone $this->date_heure_souhaitee;
        $dateFin->addMinutes($this->duree_minutes);
        
        $session = Session::create([
            'tuteur_id' => $this->tuteur_id,
            'eleve_id' => $this->eleve_id,
            'cours_id' => $this->cours_id,
            'titre' => $this->cours ? $this->cours->titre : 'Session de tutorat',
            'date_heure_debut' => $this->date_heure_souhaitee,
            'date_heure_fin' => $dateFin,
            'duree_minutes' => $this->duree_minutes,
            'statut' => 'programmee',
            'prix' => $this->prix,
            'notes_eleve' => $this->notes,
        ]);

        return $session;
    }

    public function annuler()
    {
        $this->update([
            'statut' => 'annulee',
            'date_annulation' => now()
        ]);
    }

    public function expirer()
    {
        if ($this->statut === 'expiree') {
            return;
        }

        $this->update([
            'statut' => 'expiree',
            'date_annulation' => now()
        ]);
    }
}


