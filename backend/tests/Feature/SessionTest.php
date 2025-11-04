<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\Tuteur;
use App\Models\Eleve;
use App\Models\Session;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tymon\JWTAuth\Facades\JWTAuth;

class SessionTest extends TestCase
{
    use RefreshDatabase;

    protected $tuteur;
    protected $eleve;
    protected $tokenTuteur;
    protected $tokenEleve;

    protected function setUp(): void
    {
        parent::setUp();

        // Créer un tuteur
        $userTuteur = User::factory()->create(['role' => 'tuteur']);
        $this->tuteur = Tuteur::factory()->create(['user_id' => $userTuteur->id]);
        $this->tokenTuteur = JWTAuth::fromUser($userTuteur);

        // Créer un élève
        $userEleve = User::factory()->create(['role' => 'eleve']);
        $this->eleve = Eleve::factory()->create(['user_id' => $userEleve->id]);
        $this->tokenEleve = JWTAuth::fromUser($userEleve);
    }

    /** @test */
    public function tuteur_peut_creer_session()
    {
        $donneesSession = [
            'titre' => 'Cours de Mathématiques',
            'description' => 'Algèbre linéaire',
            'eleve_id' => $this->eleve->id,
            'date_heure_debut' => now()->addDays(1)->toDateTimeString(),
            'duree_minutes' => 90,
            'prix' => 7500,
        ];

        $response = $this->withHeaders([
            'Authorization' => 'Bearer ' . $this->tokenTuteur,
        ])->postJson('/api/sessions', $donneesSession);

        $response->assertStatus(201)
                ->assertJson([
                    'success' => true,
                    'message' => 'Session créée avec succès'
                ]);

        $this->assertDatabaseHas('sessions', [
            'titre' => 'Cours de Mathématiques',
            'tuteur_id' => $this->tuteur->id,
            'eleve_id' => $this->eleve->id,
        ]);
    }

    /** @test */
    public function eleve_ne_peut_pas_creer_session()
    {
        $donneesSession = [
            'titre' => 'Cours de Mathématiques',
            'eleve_id' => $this->eleve->id,
            'date_heure_debut' => now()->addDays(1)->toDateTimeString(),
            'duree_minutes' => 90,
            'prix' => 7500,
        ];

        $response = $this->withHeaders([
            'Authorization' => 'Bearer ' . $this->tokenEleve,
        ])->postJson('/api/sessions', $donneesSession);

        $response->assertStatus(403);
    }

    /** @test */
    public function tuteur_peut_voir_ses_sessions()
    {
        Session::factory()->create([
            'tuteur_id' => $this->tuteur->id,
            'eleve_id' => $this->eleve->id,
        ]);

        $response = $this->withHeaders([
            'Authorization' => 'Bearer ' . $this->tokenTuteur,
        ])->getJson('/api/sessions');

        $response->assertStatus(200)
                ->assertJson(['success' => true])
                ->assertJsonStructure([
                    'sessions' => [
                        'data' => [
                            '*' => [
                                'id',
                                'titre',
                                'tuteur',
                                'eleve',
                                'date_heure_debut',
                                'statut',
                                'prix'
                            ]
                        ]
                    ]
                ]);
    }

    /** @test */
    public function session_peut_etre_rejointe()
    {
        $session = Session::factory()->create([
            'tuteur_id' => $this->tuteur->id,
            'eleve_id' => $this->eleve->id,
            'statut' => 'programmee',
            'date_heure_debut' => now()->addMinutes(10),
        ]);

        $response = $this->withHeaders([
            'Authorization' => 'Bearer ' . $this->tokenTuteur,
        ])->postJson("/api/sessions/{$session->id}/rejoindre");

        $response->assertStatus(200)
                ->assertJson([
                    'success' => true,
                    'lien_videoconference' => $session->lien_videoconference
                ]);
    }

    /** @test */
    public function validation_donnees_session()
    {
        $donneesInvalides = [
            'titre' => '', // Titre vide
            'date_heure_debut' => now()->subDays(1)->toDateTimeString(), // Date passée
            'duree_minutes' => 20, // Durée trop courte
            'prix' => 500, // Prix trop bas
        ];

        $response = $this->withHeaders([
            'Authorization' => 'Bearer ' . $this->tokenTuteur,
        ])->postJson('/api/sessions', $donneesInvalides);

        $response->assertStatus(422)
                ->assertJsonValidationErrors([
                    'titre',
                    'date_heure_debut',
                    'duree_minutes',
                    'prix'
                ]);
    }
}