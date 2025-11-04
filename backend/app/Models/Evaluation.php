<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Evaluation extends Model
{
    use HasFactory;

    protected $fillable = [
        'session_id',
        'evaluateur_id',
        'evalue_id',
        'note_globale',
        'critere_pedagogie',
        'critere_ponctualite',
        'critere_patience',
        'critere_clarte',
        'commentaire',
        'est_visible',
    ];

    protected $casts = [
        'note_globale' => 'decimal:2',
        'critere_pedagogie' => 'integer',
        'critere_ponctualite' => 'integer',
        'critere_patience' => 'integer',
        'critere_clarte' => 'integer',
        'est_visible' => 'boolean',
    ];

    // Relations
    public function session()
    {
        return $this->belongsTo(Session::class);
    }

    public function evaluateur()
    {
        return $this->belongsTo(User::class, 'evaluateur_id');
    }

    public function evalue()
    {
        return $this->belongsTo(User::class, 'evalue_id');
    }

    // Scopes
    public function scopeVisibles($query)
    {
        return $query->where('est_visible', true);
    }

    public function scopeParNote($query, $noteMin)
    {
        return $query->where('note_globale', '>=', $noteMin);
    }

    // Accessors
    public function getNoteSurCinqAttribute()
    {
        return round($this->note_globale / 2, 1); // Convertir sur 5
    }

    // Méthodes utilitaires
    public function calculerNoteMoyenne(): float
    {
        $criteres = [
            $this->critere_pedagogie,
            $this->critere_ponctualite,
            $this->critere_patience,
            $this->critere_clarte,
        ];

        $moyenne = array_sum($criteres) / count($criteres);
        return round($moyenne * 2, 2); // Convertir sur 10
    }
}


