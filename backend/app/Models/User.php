<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Tymon\JWTAuth\Contracts\JWTSubject;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable implements JWTSubject
{
    use HasFactory, Notifiable, HasRoles;

    protected $fillable = [
        'nom',
        'prenom',
        'email',
        'password',
        'telephone',
        'avatar_url',
        'role',
        'derniere_connexion',
        'actif',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'derniere_connexion' => 'datetime',
        'actif' => 'boolean',
    ];

    // JWT Methods
    public function getJWTIdentifier()
    {
        return $this->getKey();
    }

    public function getJWTCustomClaims()
    {
        return [
            'role' => $this->role,
            'nom' => $this->nom,
            'prenom' => $this->prenom,
        ];
    }

    // Relations
    public function tuteur()
    {
        return $this->hasOne(Tuteur::class);
    }

    public function eleve()
    {
        return $this->hasOne(Eleve::class);
    }

    public function sessionsCommeTuteur()
    {
        return $this->hasMany(Session::class, 'tuteur_id');
    }

    public function sessionsCommeEleve()
    {
        return $this->hasMany(Session::class, 'eleve_id');
    }

    public function paiements()
    {
        return $this->hasMany(Paiement::class);
    }

    public function evaluationsDonnees()
    {
        return $this->hasMany(Evaluation::class, 'evaluateur_id');
    }

    public function evaluationsRecues()
    {
        return $this->hasMany(Evaluation::class, 'evalue_id');
    }

    // Scopes
    public function scopeActifs($query)
    {
        return $query->where('actif', true);
    }

    public function scopeParRole($query, $role)
    {
        return $query->where('role', $role);
    }

    // Accessors
    public function getNomCompletAttribute()
    {
        return $this->prenom . ' ' . $this->nom;
    }

    public function getInitialesAttribute()
    {
        return strtoupper(substr($this->prenom, 0, 1) . substr($this->nom, 0, 1));
    }
}