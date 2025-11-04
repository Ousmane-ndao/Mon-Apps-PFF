# 🛠️ Installation et Configuration du Backend

## 📋 Prérequis

Avant de commencer, assurez-vous d'avoir installé :

- ✅ **PHP 8.1 ou supérieur** (vous avez PHP 8.4.7 ✅)
- ✅ **Composer** (vous avez Composer 2.8.9 ✅)
- ✅ **MySQL** avec la base de données `kaydiagueteam` créée
- ✅ **Extension PHP** : PDO, OpenSSL, Mbstring, Tokenizer, JSON, XML, Ctype

---

## 🚀 Installation Complète du Backend

### Étape 1 : Installer les Dépendances PHP

```bash
cd C:\Users\ousma\Downloads\reatpff\project\backend
composer install
```

**Durée** : 2-5 minutes (première fois)

Cette commande va installer tous les packages nécessaires :
- Laravel Framework
- JWT Authentication
- Spatie Permissions
- DomPDF
- Maatwebsite Excel
- Et tous les autres dépendances

---

### Étape 2 : Configuration de l'Environnement

#### 2.1 Vérifier le fichier `.env`

Le fichier `backend/.env` doit contenir :

```env
APP_NAME="Kay diague.sn"
APP_ENV=local
APP_KEY=
APP_DEBUG=true
APP_URL=http://localhost:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=kaydiagueteam
DB_USERNAME=root
DB_PASSWORD=votre_mot_de_passe_mysql

JWT_SECRET=
JWT_TTL=60
```

#### 2.2 Générer la Clé de l'Application

```bash
php artisan key:generate
```

Cette commande va générer `APP_KEY` dans le fichier `.env`.

#### 2.3 Générer la Clé JWT

```bash
php artisan jwt:secret
```

Cette commande va générer `JWT_SECRET` dans le fichier `.env`.

---

### Étape 3 : Configuration de la Base de Données

#### 3.1 Créer la Base de Données (si pas déjà fait)

```sql
mysql -u root -p
CREATE DATABASE kaydiagueteam CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;
```

#### 3.2 Exécuter les Migrations

```bash
php artisan migrate
```

**Cette commande va créer toutes les tables** :
- `users` - Utilisateurs
- `tuteurs` - Tuteurs
- `eleves` - Élèves
- `sessions` - Sessions de cours
- `cours` - Cours
- `ressources` - Ressources pédagogiques
- `evaluations` - Évaluations
- `reservations` - Réservations
- `paiements` - Paiements
- `matieres` - Matières
- `niveaux_scolaires` - Niveaux scolaires
- `messages` - Messages
- Et les tables de liaison

**Durée** : 10-30 secondes

---

### Étape 4 : Créer le Lien Symbolique pour les Fichiers

```bash
php artisan storage:link
```

Cette commande crée un lien symbolique pour accéder aux fichiers uploadés via l'URL publique.

---

### Étape 5 : Optimiser l'Application (Optionnel)

```bash
# Optimiser l'autoloader
composer dump-autoload

# Mettre en cache la configuration (pour la production)
php artisan config:cache

# Mettre en cache les routes (pour la production)
php artisan route:cache
```

---

## ✅ Vérification de l'Installation

### Test 1 : Vérifier les Dépendances

```bash
composer show
```

Vous devriez voir tous les packages installés.

### Test 2 : Vérifier la Connexion à la Base de Données

```bash
php artisan migrate:status
```

Vous devriez voir la liste des migrations.

### Test 3 : Tester le Serveur

```bash
php artisan serve
```

Ouvrez http://localhost:8000 dans votre navigateur.

---

## 🔧 Script d'Installation Automatique

Pour simplifier, vous pouvez utiliser le script `DEMARRER_TEST.bat` qui fait tout automatiquement :

```bash
DEMARRER_TEST.bat
```

---

## 📦 Structure des Fichiers Installés

Après `composer install`, vous aurez :

```
backend/
├── vendor/              # Toutes les dépendances PHP
├── bootstrap/
├── config/              # Fichiers de configuration
├── database/
│   └── migrations/      # Migrations de la base de données
├── app/
│   ├── Http/
│   │   ├── Controllers/ # Contrôleurs API
│   │   ├── Middleware/  # Middlewares
│   │   └── Requests/    # Form Requests
│   ├── Models/          # Modèles Eloquent
│   └── Services/        # Services métier
└── routes/
    └── api.php          # Routes API
```

---

## ⚠️ Résolution des Problèmes

### Erreur : "Class not found"

```bash
composer dump-autoload
```

### Erreur : "PDO Exception - Connection refused"

1. Vérifiez que MySQL est démarré
2. Vérifiez les identifiants dans `.env`
3. Vérifiez que la base `kaydiagueteam` existe

### Erreur : "Memory limit exhausted"

Augmentez la limite de mémoire PHP dans `php.ini` :
```ini
memory_limit = 512M
```

Ou temporairement :
```bash
php -d memory_limit=512M artisan migrate
```

---

## 🎯 Résumé des Commandes

```bash
# 1. Installer les dépendances
composer install

# 2. Générer les clés
php artisan key:generate
php artisan jwt:secret

# 3. Exécuter les migrations
php artisan migrate

# 4. Créer le lien de stockage
php artisan storage:link

# 5. Démarrer le serveur
php artisan serve
```

---

**Le backend est maintenant prêt ! 🚀**

