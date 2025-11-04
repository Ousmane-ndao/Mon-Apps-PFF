# ⚡ Guide d'Installation Rapide du Backend

## 🎯 Installation en 5 Étapes

### Méthode Automatique (Recommandée) ⭐

**Double-cliquez sur :**
```
INSTALLER_BACKEND.bat
```

Ce script fait **TOUT automatiquement** :
1. ✅ Installe les dépendances (`composer install`)
2. ✅ Génère les clés (`APP_KEY` et `JWT_SECRET`)
3. ✅ Crée le lien de stockage
4. ✅ Exécute les migrations (crée les tables)
5. ✅ Optimise l'autoloader

---

### Méthode Manuelle

#### 1️⃣ Installer les Dépendances

```bash
cd C:\Users\ousma\Downloads\reatpff\project\backend
composer install
```

⏱️ **Durée** : 2-5 minutes

---

#### 2️⃣ Générer les Clés

```bash
php artisan key:generate
php artisan jwt:secret
```

---

#### 3️⃣ Créer le Lien de Stockage

```bash
php artisan storage:link
```

---

#### 4️⃣ Exécuter les Migrations

```bash
php artisan migrate
```

Cela va créer toutes les tables dans la base `kaydiagueteam`.

---

#### 5️⃣ Démarrer le Serveur

```bash
php artisan serve
```

✅ **Backend accessible sur** : http://localhost:8000

---

## 📋 Checklist

Avant de commencer, vérifiez :

- [x] PHP installé (vous avez PHP 8.4.7 ✅)
- [x] Composer installé (vous avez Composer 2.8.9 ✅)
- [x] MySQL démarré
- [x] Base de données `kaydiagueteam` créée
- [x] Fichier `backend/.env` configuré avec :
  - `DB_DATABASE=kaydiagueteam`
  - `DB_USERNAME=root`
  - `DB_PASSWORD=votre_mot_de_passe`

---

## ✅ Vérification

Après l'installation, testez :

```bash
# Vérifier que le serveur démarre
php artisan serve
```

Ouvrez http://localhost:8000 dans votre navigateur.

---

**C'est tout ! Le backend est maintenant installé. 🚀**

