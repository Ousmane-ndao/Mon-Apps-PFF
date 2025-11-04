<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\Tuteur;
use App\Models\Eleve;
use App\Models\Session;
use App\Models\Ressource;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tymon\JWTAuth\Facades\JWTAuth;

class RessourceTest extends TestCase
{
    use RefreshDatabase;

    protected $tuteur;
    protected $eleve;
    protected $session;
    protected $tokenTuteur;
    protected $tokenEleve;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');

        // Créer un tuteur
        $userTuteur = User::factory()->create(['role' => 'tuteur']);
        $this->tuteur = Tuteur::factory()->create(['user_id' => $userTuteur->id]);
        $this->tokenTuteur = JWTAuth::fromUser($userTuteur);

        // Créer un élève
        $userEleve = User::factory()->create(['role' => 'eleve']);
        $this->eleve = Eleve::factory()->create(['user_id' => $userEleve->id]);
        $this->tokenEleve = JWTAuth::fromUser($userEleve);

        // Créer une session
        $this->session = Session::factory()->create([
            'tuteur_id' => $this->tuteur->id,
            'eleve_id' => $this->eleve->id,
        ]);
    }

    /** @test */
    public function tuteur_peut_ajouter_ressource_a_session()
    {
        $fichier = UploadedFile::fake()->create('cours.pdf', 1024, 'application/pdf');

        $donneesRessource = [
            'session_id' => $this->session->id,
            'nom_fichier' => 'Cours de Mathématiques',
            'type_fichier' => 'document',
            'description' => 'Support de cours',
            'visible_eleve' => true,
            'fichier' => $fichier,
        ];

        $response = $this->withHeaders([
            'Authorization' => 'Bearer ' . $this->tokenTuteur,
        ])->postJson('/api/ressources', $donneesRessource);

        $response->assertStatus(201)
                ->assertJson([
                    'success' => true,
                    'message' => 'Ressource ajoutée avec succès'
                ]);

        $this->assertDatabaseHas('ressources', [
            'session_id' => $this->session->id,
            'nom_fichier' => 'Cours de Mathématiques',
            'type_fichier' => 'document',
            'proprietaire_id' => $this->tuteur->user_id,
        ]);

        Storage::disk('public')->assertExists('ressources/' . $fichier->hashName());
    }

    /** @test */
    public function eleve_peut_voir_ressources_session()
    {
        $ressource = Ressource::factory()->create([
            'session_id' => $this->session->id,
            'proprietaire_id' => $this->tuteur->user_id,
            'visible_eleve' => true,
        ]);

        $response = $this->withHeaders([
            'Authorization' => 'Bearer ' . $this->tokenEleve,
        ])->getJson('/api/ressources?session_id=' . $this->session->id);

        $response->assertStatus(200)
                ->assertJson(['success' => true])
                ->assertJsonFragment([
                    'id' => $ressource->id,
                    'nom_fichier' => $ressource->nom_fichier,
                ]);
    }

    /** @test */
    public function tuteur_peut_supprimer_ses_ressources()
    {
        $ressource = Ressource::factory()->create([
            'session_id' => $this->session->id,
            'proprietaire_id' => $this->tuteur->user_id,
        ]);

        $response = $this->withHeaders([
            'Authorization' => 'Bearer ' . $this->tokenTuteur,
        ])->deleteJson("/api/ressources/{$ressource->id}");

        $response->assertStatus(200)
                ->assertJson([
                    'success' => true,
                    'message' => 'Ressource supprimée avec succès'
                ]);

        $this->assertDatabaseMissing('ressources', ['id' => $ressource->id]);
    }

    /** @test */
    public function eleve_ne_peut_pas_supprimer_ressources()
    {
        $ressource = Ressource::factory()->create([
            'session_id' => $this->session->id,
            'proprietaire_id' => $this->tuteur->user_id,
        ]);

        $response = $this->withHeaders([
            'Authorization' => 'Bearer ' . $this->tokenEleve,
        ])->deleteJson("/api/ressources/{$ressource->id}");

        $response->assertStatus(403);
    }

    /** @test */
    public function validation_upload_fichier()
    {
        $fichierTropGros = UploadedFile::fake()->create('gros_fichier.pdf', 60000); // 60MB

        $donneesRessource = [
            'session_id' => $this->session->id,
            'nom_fichier' => 'Fichier trop gros',
            'type_fichier' => 'document',
            'fichier' => $fichierTropGros,
        ];

        $response = $this->withHeaders([
            'Authorization' => 'Bearer ' . $this->tokenTuteur,
        ])->postJson('/api/ressources', $donneesRessource);

        $response->assertStatus(422)
                ->assertJsonValidationErrors(['fichier']);
    }
}