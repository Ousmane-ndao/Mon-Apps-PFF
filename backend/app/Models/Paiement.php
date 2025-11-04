<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Paiement extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'type_paiement',
        'reference_id',
        'montant',
        'devise',
        'methode_paiement',
        'statut',
        'transaction_id',
        'reference_externe',
        'frais_plateforme',
        'montant_net',
        'numero_telephone',
        'metadata',
        'date_transaction',
    ];

    protected $casts = [
        'montant' => 'decimal:2',
        'frais_plateforme' => 'decimal:2',
        'montant_net' => 'decimal:2',
        'metadata' => 'array',
        'date_transaction' => 'datetime',
    ];

    // Relations
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // Scopes
    public function scopeReussis($query)
    {
        return $query->where('statut', 'reussie');
    }

    public function scopeParMethode($query, $methode)
    {
        return $query->where('methode_paiement', $methode);
    }

    public function scopeParStatut($query, $statut)
    {
        return $query->where('statut', $statut);
    }

    // Accessors
    public function getStatutFormateAttribute()
    {
        return match($this->statut) {
            'en_attente' => 'En attente',
            'en_cours' => 'En cours',
            'reussie' => 'Réussie',
            'echec' => 'Échec',
            'annule' => 'Annulé',
            'remboursee' => 'Remboursé',
            default => $this->statut
        };
    }

    public function getMethodeFormateeAttribute()
    {
        return match($this->methode_paiement) {
            'stripe' => 'Stripe',
            'orange_money' => 'Orange Money',
            'wave' => 'Wave',
            'carte_bancaire' => 'Carte bancaire',
            default => $this->methode_paiement
        };
    }

    // Méthodes utilitaires
    public function peutEtreAnnulee(): bool
    {
        return in_array($this->statut, ['en_attente', 'en_cours']);
    }

    public function marquerCommeReussie()
    {
        $this->update([
            'statut' => 'reussie',
            'date_transaction' => now()
        ]);
    }
}


