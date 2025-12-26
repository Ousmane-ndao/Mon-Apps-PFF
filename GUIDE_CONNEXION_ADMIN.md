# Guide de Connexion Administrateur

## 📋 Vue d'ensemble

Le système supporte les utilisateurs avec le rôle `admin`, mais l'inscription via le formulaire frontend ne permet pas de créer directement un compte admin pour des raisons de sécurité.

## 🔐 Méthode 1 : Créer un admin via SQL (Recommandé)

### Étapes :

1. **Exécuter le script SQL :**
   ```bash
   mysql -u root -p kaydiagueteam < CREER_ADMIN.sql
   ```

2. **Identifiants par défaut créés :**
   - **Email :** `admin@kaydiague.sn`
   - **Mot de passe :** `password`
   - **Rôle :** `admin`

3. **Se connecter via le frontend :**
   - Ouvrez l'application
   - Utilisez les identifiants ci-dessus

### 🔑 Changer le mot de passe

Si vous voulez utiliser un autre mot de passe, vous devez le hasher avec bcrypt. Vous pouvez utiliser ce script PHP :

```php
<?php
// hasher_password.php
$password = 'votre_nouveau_mot_de_passe';
echo password_hash($password, PASSWORD_BCRYPT);
?>
```

Puis mettre à jour l'utilisateur :
```sql
UPDATE users 
SET password = 'votre_hash_bcrypt' 
WHERE email = 'admin@kaydiague.sn';
```

## 🛠️ Méthode 2 : Créer un admin via Tinker (Laravel)

1. **Se connecter à Tinker :**
   ```bash
   cd backend
   php artisan tinker
   ```

2. **Créer l'utilisateur admin :**
   ```php
   $admin = App\Models\User::create([
       'nom' => 'Admin',
       'prenom' => 'System',
       'email' => 'admin@kaydiague.sn',
       'password' => Hash::make('votre_mot_de_passe'),
       'role' => 'admin',
       'actif' => true,
       'email_verified_at' => now(),
   ]);
   ```

## ✅ Vérifier la connexion

Après création, vous pouvez vous connecter avec :
- **Email :** `admin@kaydiague.sn`
- **Mot de passe :** `password` (ou celui que vous avez défini)

## 🔒 Sécurité

⚠️ **Important :** 
- Changez le mot de passe par défaut immédiatement après la première connexion
- Ne partagez jamais les identifiants admin
- Utilisez des mots de passe forts (minimum 12 caractères, avec majuscules, minuscules, chiffres et symboles)

## 📝 Permissions Admin

Les utilisateurs avec le rôle `admin` ont accès à :
- Toutes les fonctionnalités de gestion
- Le tableau de bord administrateur
- La gestion des utilisateurs
- Les statistiques globales
- La modération des contenus

## 🆘 Problèmes courants

### L'utilisateur admin n'apparaît pas
- Vérifiez que l'insertion s'est bien passée : `SELECT * FROM users WHERE role = 'admin';`
- Vérifiez que `actif = 1`

### Impossible de se connecter
- Vérifiez que le mot de passe est correctement hashé
- Vérifiez que l'email correspond exactement (attention aux espaces)

### Erreur "Role not found"
- Vérifiez que le rôle est exactement `'admin'` (en minuscules)







