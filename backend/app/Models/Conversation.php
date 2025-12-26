<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Conversation extends Model
{
    use HasFactory;

    protected $fillable = [
        'participant1_id',
        'participant2_id',
        'derniere_activite',
    ];

    protected $casts = [
        'derniere_activite' => 'datetime',
    ];

    // Relations
    public function participant1()
    {
        return $this->belongsTo(User::class, 'participant1_id');
    }

    public function participant2()
    {
        return $this->belongsTo(User::class, 'participant2_id');
    }

    public function messages()
    {
        return $this->hasMany(Message::class);
    }

    // Méthodes utilitaires
    public function getOtherParticipant($userId)
    {
        if ($this->participant1_id == $userId) {
            return $this->participant2;
        }
        return $this->participant1;
    }

    public static function getOrCreate($userId1, $userId2)
    {
        // S'assurer que participant1_id < participant2_id pour l'unicité
        $p1 = min($userId1, $userId2);
        $p2 = max($userId1, $userId2);

        return static::firstOrCreate(
            ['participant1_id' => $p1, 'participant2_id' => $p2],
            ['derniere_activite' => now()]
        );
    }
}







