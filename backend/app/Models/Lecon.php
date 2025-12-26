<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Lecon extends Model
{
    use HasFactory;

    protected $fillable = [
        'cours_id',
        'titre',
        'description',
        'contenu',
        'ordre',
        'duree_minutes',
        'type',
        'url_video',
        'fichier_url',
        'fichier_nom',
        'fichier_type',
        'fichier_taille',
        'est_gratuit',
        'est_actif',
    ];

    protected $casts = [
        'ordre' => 'integer',
        'duree_minutes' => 'integer',
        'fichier_taille' => 'integer',
        'est_gratuit' => 'boolean',
        'est_actif' => 'boolean',
    ];

    // Relations
    public function cours()
    {
        return $this->belongsTo(Cours::class);
    }

    // Scopes
    public function scopeActives($query)
    {
        return $query->where('est_actif', true);
    }

    public function scopeParOrdre($query)
    {
        return $query->orderBy('ordre', 'asc');
    }

    public function scopeGratuites($query)
    {
        return $query->where('est_gratuit', true);
    }

    public function scopeParType($query, $type)
    {
        return $query->where('type', $type);
    }

    // Accessors
    public function getDureeFormateeAttribute()
    {
        if (!$this->duree_minutes) {
            return null;
        }
        
        $heures = intval($this->duree_minutes / 60);
        $minutes = $this->duree_minutes % 60;
        
        if ($heures > 0) {
            return $heures . 'h' . ($minutes > 0 ? $minutes . 'min' : '');
        }
        return $minutes . 'min';
    }

    public function getTypeFormateAttribute()
    {
        return match($this->type) {
            'video' => 'Vidéo',
            'document' => 'Document',
            'texte' => 'Texte',
            'exercice' => 'Exercice',
            'quiz' => 'Quiz',
            default => $this->type
        };
    }

    public function getFichierTailleFormateeAttribute()
    {
        if (!$this->fichier_taille) {
            return null;
        }
        
        $bytes = $this->fichier_taille;
        $units = ['B', 'KB', 'MB', 'GB'];
        
        for ($i = 0; $bytes > 1024 && $i < count($units) - 1; $i++) {
            $bytes /= 1024;
        }
        
        return round($bytes, 2) . ' ' . $units[$i];
    }
}

