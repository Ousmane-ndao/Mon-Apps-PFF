# Backend API - Kay diague.sn

API Laravel pour la plateforme de tutorat Kay diague.sn.

## 📋 Prérequis

- PHP >= 8.1
- Composer
- MySQL >= 8.0
- Node.js & NPM (pour les assets)

## 🚀 Installation

### 1. Cloner le repository

```bash
cd backend
```

### 2. Installer les dépendances

```bash
composer install
```

### 3. Configuration

Copier le fichier `.env.example` vers `.env` :

```bash
cp .env.example .env
```

Configurer les variables d'environnement dans `.env` :

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=kaydiagueteam
DB_USERNAME=root
DB_PASSWORD=your_password
```

Générer la clé d'application :

```bash
php artisan key:generate
```

Configurer JWT :

```bash
php artisan jwt:secret
```

### 4. Base de données

Créer la base de données :

```sql
CREATE DATABASE kaydiagueteam CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Exécuter les migrations :

```bash
php artisan migrate
```

(Optionnel) Charger les données de test :

```bash
php artisan db:seed
```

### 5. Stockage des fichiers

Créer le lien symbolique pour le stockage public :

```bash
php artisan storage:link
```

Assurez-vous que le dossier `storage/app/public` existe et est accessible.

## 🔐 Configuration JWT

Le backend utilise `tymon/jwt-auth` pour l'authentification JWT. La configuration se trouve dans `config/jwt.php`.

**Important** : Générez un secret JWT avec `php artisan jwt:secret`.

## 💳 Configuration des paiements

### Orange Money

Dans `.env`, configurer :

```env
ORANGE_MONEY_API_URL=https://api.orange.com/orange-money-webpay/dev/v1
ORANGE_MONEY_API_KEY=your_api_key
ORANGE_MONEY_SECRET=your_secret
```

### Wave

Dans `.env`, configurer :

```env
WAVE_API_URL=https://api.wave.com/v1
WAVE_API_KEY=your_api_key
WAVE_SECRET=your_secret
```

### Stripe

Dans `.env`, configurer :

```env
STRIPE_KEY=your_stripe_key
STRIPE_SECRET=your_stripe_secret
STRIPE_WEBHOOK_SECRET=your_webhook_secret
```

## 🧪 Tests

Exécuter les tests :

```bash
php artisan test
```

Tests avec coverage :

```bash
php artisan test --coverage
```

## 📡 API Endpoints

### ts automatisés
```
Authentification

- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `POST /api/auth/logout` - Déconnexion
- `POST /api/auth/refresh` - Rafraîchir le token
- `GET /api/auth/profile` - Profil utilisateur

### Sessions

- `GET /api/sessions` - Liste des sessions
- `POST /api/sessions` - Créer une session (tuteur)
- `GET /api/sessions/{id}` - Détails session
- `PUT /api/sessions/{id}` - Modifier session (tuteur)
- `DELETE /api/sessions/{id}` - Annuler session (tuteur)
- `POST /api/sessions/{id}/rejoindre` - Rejoindre session

### Cours

- `GET /api/cours` - Liste des cours
- `POST /api/cours` - Créer un cours (tuteur)
- `GET /api/cours/{id}` - Détails cours
- `PUT /api/cours/{id}` - Modifier cours (tuteur)
- `DELETE /api/cours/{id}` - Supprimer cours (tuteur)

### Tuteurs

- `GET /api/tuteurs` - Recherche de tuteurs
- `GET /api/tuteurs/{id}` - Profil tuteur
- `GET /api/tuteurs/mes-eleves/liste` - Mes élèves (tuteur)

### Réservations

- `GET /api/reservations` - Liste des réservations
- `POST /api/reservations` - Créer une réservation (élève)
- `GET /api/reservations/{id}` - Détails réservation
- `PUT /api/reservations/{id}/confirmer` - Confirmer réservation (tuteur)
- `PUT /api/reservations/{id}/annuler` - Annuler réservation

### Ressources

- `GET /api/ressources` - Liste des ressources
- `POST /api/ressources` - Ajouter une ressource
- `GET /api/ressources/{id}` - Détails ressource
- `PUT /api/ressources/{id}` - Modifier ressource
- `DELETE /api/ressources/{id}` - Supprimer ressource
- `GET /api/ressources/{id}/telecharger` - Télécharger ressource

### Évaluations

- `GET /api/evaluations` - Liste des évaluations
- `POST /api/evaluations` - Créer une évaluation
- `GET /api/evaluations/{id}` - Détails évaluation
- `PUT /api/evaluations/{id}` - Modifier évaluation
- `DELETE /api/evaluations/{id}` - Supprimer évaluation

### Paiements

- `GET /api/paiements` - Liste des paiements
- `POST /api/paiements` - Initier un paiement
- `GET /api/paiements/{id}/statut` - Vérifier statut
- `GET /api/paiements/export/revenus` - Export revenus (tuteur)

### Webhooks

- `POST /api/webhooks/orange-money` - Webhook Orange Money
- `POST /api/webhooks/wave` - Webhook Wave
- `POST /api/webhooks/stripe` - Webhook Stripe

### Admin

- `GET /api/admin/dashboard` - Tableau de bord admin
- `GET /api/admin/utilisateurs` - Liste utilisateurs
- `GET /api/admin/statistiques` - Statistiques globales
- `POST /api/admin/export/{type}` - Export données

## 🔒 Authentification

Toutes les routes (sauf `/api/auth/*` et `/api/webhooks/*`) nécessitent une authentification JWT.

Ajouter le header :

```
Authorization: Bearer {token}
```

## 📝 Documentation

La documentation complète de l'API sera disponible sur `/api/documentation` (à implémenter).

## 🛠️ Structure du projet

```
backend/
├── app/
│   ├── Http/
│   │   ├── Controllers/    # Contrôleurs API
│   │   ├── Middleware/    # Middlewares
│   │   └── Requests/       # Validation des requêtes
│   ├── Models/             # Modèles Eloquent
│   └── Services/           # Services métier
├── config/                 # Configuration
├── database/
│   └── migrations/         # Migrations base de données
├── routes/
│   └── api.php            # Routes API
└── tests/                  # Tes
## 🚀 Déploiement

### Production

1. Mettre `APP_DEBUG=false` dans `.env`
2. Mettre `APP_ENV=production` dans `.env`
3. Optimiser l'application :

```bash
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan optimize
```

4. Configurer le serveur web (Nginx/Apache) pour pointer vers `public/`

## 📞 Support

Pour toute question ou problème, contacter l'équipe de développement.

## 📄 Licence

Propriétaire - Kay diague.sn


