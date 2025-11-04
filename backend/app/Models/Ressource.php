<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Ressource extends Model
{
    use HasFactory;

    protected $fillable = [
        'session_id',
        'cours_id',
        'titre',
        'description',
        'type',
        'fichier_url',
        'fichier_nom',
        'fichier_taille',
        'mime_type',
        'est_public',
    ];

    protected $casts = [
        'est_public' => 'boolean',
        'fichier_taille' => 'integer',
    ];

    // Relations
    public function session()
    {
        return $this->belongsTo(Session::class);
    }

    public function cours()
    {
        return $this->belongsTo(Cours::class);
    }

    // Scopes
    public function scopePubliques($query)
    {
        return $query->where('est_public', true);
    }

    public function scopeParType($query, $type)
    {
        return $query->where('type', $type);
    }

    // Accessors
    public function getTailleFormateeAttribute()
    {
        $taille = $this->fichier_taille;
        
        if ($taille < 1024) {
            return $taille . ' B';
        } elseif ($taille < 1048576) {
            return round($taille / 1024, 2) . ' KB';
        } elseif ($taille < 1073741824) {
            return round($taille / 1048576, 2) . ' MB';
        } else {
            return round($taille / 1073741824, 2) . ' GB';
        }
    }

    public function getTypeFormateAttribute()
    {
        return match($this->type) {
            'document' => 'Document',
            'video' => 'Vidéo',
            'audio' => 'Audio',
            'lien' => 'Lien',
            'image' => 'Image',
            default => $this->type
        };
    }
}


