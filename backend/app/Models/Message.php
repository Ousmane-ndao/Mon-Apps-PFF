<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Message extends Model
{
    use HasFactory;

    protected $fillable = [
        'conversation_id',
        'expediteur_id',
        'destinataire_id',
        'session_id',
        'contenu',
        'type',
        'fichier_url',
        'lu',
    ];

    protected $casts = [
        'lu' => 'boolean',
    ];

    // Relations
    public function expediteur()
    {
        return $this->belongsTo(User::class, 'expediteur_id');
    }

    public function destinataire()
    {
        return $this->belongsTo(User::class, 'destinataire_id');
    }

    public function conversation()
    {
        return $this->belongsTo(Conversation::class);
    }

    public function session()
    {
        return $this->belongsTo(Session::class);
    }

    // Scopes
    public function scopeNonLus($query)
    {
        return $query->where('lu', false);
    }

    public function scopeParSession($query, $sessionId)
    {
        return $query->where('session_id', $sessionId);
    }

    public function scopeConversation($query, $userId1, $userId2)
    {
        // Cette méthode est conservée pour compatibilité mais utilise maintenant conversation_id
        $p1 = min($userId1, $userId2);
        $p2 = max($userId1, $userId2);
        
        $conversation = Conversation::where(function($q) use ($p1, $p2) {
            $q->where('participant1_id', $p1)
              ->where('participant2_id', $p2);
        })->first();
        
        if ($conversation) {
            return $query->where('conversation_id', $conversation->id);
        }
        
        return $query->whereRaw('1 = 0'); // Retourne aucun résultat si la conversation n'existe pas
    }

    // Méthodes utilitaires
    public function marquerCommeLu()
    {
        $this->update([
            'lu' => true
        ]);
    }
}


