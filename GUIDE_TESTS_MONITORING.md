# 🧪 Guide pour Tests et Monitoring

## 📋 Tests Automatisés

### 1. Configuration PHPUnit

Le fichier `phpunit.xml` est déjà configuré dans Laravel. Vous pouvez lancer les tests avec :

```bash
cd backend
php artisan test
```

### 2. Créer des Tests Unitaires

#### Exemple : Test du Service VideoConferenceService

Créez `backend/tests/Unit/Services/VideoConferenceServiceTest.php` :

```php
<?php

namespace Tests\Unit\Services;

use Tests\TestCase;
use App\Services\VideoConferenceService;

class VideoConferenceServiceTest extends TestCase
{
    public function test_generer_lien_session()
    {
        $service = new VideoConferenceService();
        $lien = $service->genererLienSession(1, 'Test Session');

        $this->assertStringContainsString('kaydiague', $lien);
        $this->assertStringContainsString('1', $lien);
    }

    public function test_valider_lien()
    {
        $service = new VideoConferenceService();
        $lienValide = 'https://meet.jit.si/kaydiague-test-1';
        $lienInvalide = 'https://malicious-site.com/fake';

        $this->assertTrue($service->validerLien($lienValide));
        $this->assertFalse($service->validerLien($lienInvalide));
    }
}
```

#### Exemple : Test du Controller NiveauScolaireController

Créez `backend/tests/Feature/Controllers/NiveauScolaireControllerTest.php` :

```php
<?php

namespace Tests\Feature\Controllers;

use Tests\TestCase;
use App\Models\User;
use App\Models\NiveauScolaire;
use Illuminate\Foundation\Testing\RefreshDatabase;

class NiveauScolaireControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_peut_creer_niveau()
    {
        $admin = User::factory()->create(['role' => 'admin']);
        
        $response = $this->actingAs($admin, 'api')
            ->postJson('/api/niveaux-scolaires', [
                'nom' => 'CP1',
                'cycle' => 'Primaire',
                'ordre' => 1,
                'description' => 'Cours préparatoire 1ère année',
                'actif' => true,
            ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('niveaux_scolaires', ['nom' => 'CP1']);
    }

    public function test_tuteur_ne_peut_pas_creer_niveau()
    {
        $tuteur = User::factory()->create(['role' => 'tuteur']);
        
        $response = $this->actingAs($tuteur, 'api')
            ->postJson('/api/niveaux-scolaires', [
                'nom' => 'CP1',
                'cycle' => 'Primaire',
                'ordre' => 1,
            ]);

        $response->assertStatus(403);
    }
}
```

### 3. Tests d'Intégration

#### Exemple : Test du Flux de Réservation

Créez `backend/tests/Feature/ReservationFlowTest.php` :

```php
<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\Tuteur;
use App\Models\Eleve;
use App\Models\Cours;
use Illuminate\Foundation\Testing\RefreshDatabase;

class ReservationFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_eleve_peut_creer_reservation()
    {
        $eleve = User::factory()->create(['role' => 'eleve']);
        $eleve->eleve()->create(['user_id' => $eleve->id]);
        
        $tuteur = User::factory()->create(['role' => 'tuteur']);
        $tuteurProfil = $tuteur->tuteur()->create(['user_id' => $tuteur->id]);
        
        $cours = Cours::factory()->create(['tuteur_id' => $tuteurProfil->id]);

        $response = $this->actingAs($eleve, 'api')
            ->postJson('/api/reservations', [
                'tuteur_id' => $tuteurProfil->id,
                'cours_id' => $cours->id,
                'date_heure_souhaitee' => now()->addDay()->toDateTimeString(),
                'duree_minutes' => 60,
                'prix' => 5000,
                'notes' => 'Test reservation',
            ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('reservations', [
            'eleve_id' => $eleve->eleve->id,
            'tuteur_id' => $tuteurProfil->id,
            'statut' => 'en_attente',
        ]);
    }
}
```

### 4. Tests Frontend (Jest)

#### Configuration Jest

Créez `jest.config.js` à la racine du projet :

```javascript
export default {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transform: {
    '^.+\\.tsx?$': 'ts-jest',
  },
};
```

#### Exemple : Test d'un Composant React

Créez `src/components/Cours/__tests__/GestionNiveaux.test.tsx` :

```typescript
import { render, screen, waitFor } from '@testing-library/react';
import GestionNiveaux from '../GestionNiveaux';

describe('GestionNiveaux', () => {
  it('affiche la liste des niveaux', async () => {
    render(<GestionNiveaux />);
    
    await waitFor(() => {
      expect(screen.getByText('Gestion des Niveaux Scolaires')).toBeInTheDocument();
    });
  });
});
```

---

## 📊 Monitoring et Logs

### 1. Configuration Laravel Logging

Laravel utilise Monolog par défaut. Les logs sont dans `storage/logs/laravel.log`.

#### Configurer les niveaux de log

Dans `backend/config/logging.php`, vous pouvez configurer :

```php
'channels' => [
    'stack' => [
        'driver' => 'stack',
        'channels' => ['daily', 'slack'],
    ],
    'daily' => [
        'driver' => 'daily',
        'path' => storage_path('logs/laravel.log'),
        'level' => env('LOG_LEVEL', 'debug'),
        'days' => 14,
    ],
],
```

### 2. Intégration Sentry

#### Installation

```bash
cd backend
composer require sentry/sentry-laravel
```

#### Configuration

1. Créez un compte sur [Sentry](https://sentry.io/)
2. Obtenez votre DSN
3. Ajoutez dans `.env` :

```env
SENTRY_LARAVEL_DSN=https://your-sentry-dsn@sentry.io/project-id
SENTRY_TRACES_SAMPLE_RATE=1.0
```

4. Publiez la configuration :

```bash
php artisan vendor:publish --provider="Sentry\Laravel\ServiceProvider"
```

#### Utilisation

Les erreurs seront automatiquement envoyées à Sentry. Vous pouvez aussi envoyer manuellement :

```php
use Sentry\State\Scope;

\Sentry\configureScope(function (Scope $scope): void {
    $scope->setUser([
        'id' => auth()->id(),
        'email' => auth()->user()->email,
    ]);
});

\Sentry\captureException($exception);
```

### 3. Monitoring des Performances

#### Utiliser Laravel Telescope (développement)

```bash
cd backend
composer require laravel/telescope --dev
php artisan telescope:install
php artisan migrate
```

#### Utiliser Laravel Debugbar (développement)

```bash
cd backend
composer require barryvdh/laravel-debugbar --dev
```

### 4. Monitoring en Production

#### Logs structurés

Créez `backend/app/Helpers/LoggerHelper.php` :

```php
<?php

namespace App\Helpers;

use Illuminate\Support\Facades\Log;

class LoggerHelper
{
    public static function logAction(string $action, array $context = [])
    {
        Log::info("Action: {$action}", [
            'user_id' => auth()->id(),
            'timestamp' => now()->toIso8601String(),
            ...$context,
        ]);
    }

    public static function logError(\Exception $e, array $context = [])
    {
        Log::error("Exception: {$e->getMessage()}", [
            'exception' => get_class($e),
            'file' => $e->getFile(),
            'line' => $e->getLine(),
            'trace' => $e->getTraceAsString(),
            'user_id' => auth()->id(),
            ...$context,
        ]);
    }
}
```

#### Alertes par email

Configurez dans `config/logging.php` :

```php
'slack' => [
    'driver' => 'slack',
    'url' => env('LOG_SLACK_WEBHOOK_URL'),
    'username' => 'Laravel Log',
    'emoji' => ':boom:',
    'level' => 'error',
],
```

---

## ✅ Checklist des Tests

- [ ] Tests unitaires pour les services
- [ ] Tests d'intégration pour les contrôleurs
- [ ] Tests E2E pour les flux critiques
- [ ] Tests de performance
- [ ] Tests de sécurité
- [ ] Coverage de code > 70%

---

## ✅ Checklist du Monitoring

- [ ] Configuration des logs Laravel
- [ ] Intégration Sentry
- [ ] Configuration des alertes
- [ ] Monitoring des performances
- [ ] Monitoring des erreurs
- [ ] Dashboard de monitoring

---

**Dernière mise à jour:** 2025-01-11



