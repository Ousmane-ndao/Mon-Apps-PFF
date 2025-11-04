# 🔧 Activer l'Extension PHP GD

## 🚨 Problème

L'erreur indique que l'extension `gd` n'est pas activée :
```
phpoffice/phpspreadsheet require ext-gd * -> it is missing from your system
```

## ✅ Solution 1 : Activer l'Extension GD (Recommandée)

### Étape 1 : Localiser le fichier php.ini

Votre fichier `php.ini` se trouve à :
```
C:\php\php.ini
```

### Étape 2 : Ouvrir php.ini

Ouvrez `C:\php\php.ini` avec un éditeur de texte (Notepad++, VS Code, etc.)

### Étape 3 : Trouver et décommenter la ligne

Recherchez la ligne :
```ini
;extension=gd
```

Ou :
```ini
;extension=gd2
```

Et enlevez le point-virgule `;` pour l'activer :
```ini
extension=gd
```

### Étape 4 : Sauvegarder et Redémarrer

1. Sauvegardez le fichier
2. **Redémarrez votre serveur web** (si vous utilisez un serveur local comme XAMPP/WAMP)
3. Ou simplement relancez les commandes PHP (CLI se met à jour automatiquement)

### Étape 5 : Vérifier

```bash
php -m | findstr /i "gd"
```

Vous devriez voir `gd` dans la liste.

---

## ✅ Solution 2 : Installer Sans Vérification (Temporaire)

Si vous voulez installer sans activer `gd` pour le moment :

```bash
cd backend
composer install --ignore-platform-req=ext-gd
```

**⚠️ Attention** : Cette solution installe les packages mais certaines fonctionnalités d'export Excel ne fonctionneront pas.

---

## 📋 Autres Extensions PHP Nécessaires pour Laravel

Vérifiez également que ces extensions sont activées :

```bash
php -m
```

Extensions recommandées :
- ✅ `openssl` - Pour HTTPS et chiffrement
- ✅ `pdo` - Pour la base de données
- ✅ `pdo_mysql` - Pour MySQL
- ✅ `mbstring` - Pour les chaînes multioctets
- ✅ `tokenizer` - Pour Laravel
- ✅ `json` - Pour JSON
- ✅ `xml` - Pour XML
- ✅ `ctype` - Pour les fonctions de type
- ✅ `fileinfo` - Pour détecter le type de fichier
- ✅ `bcmath` - Pour les calculs de précision
- ✅ `curl` - Pour les requêtes HTTP
- ✅ `gd` - Pour les images (Excel, PDF)

---

## 🔍 Vérification Complète des Extensions

Exécutez cette commande pour voir toutes les extensions :

```bash
php -m
```

Ou pour voir seulement les extensions manquantes de Laravel :

```bash
php artisan about
```

---

## 🚀 Après Activation de GD

Une fois `gd` activé, réessayez :

```bash
cd backend
composer install
```

---

**L'activation de GD devrait résoudre le problème ! 🎯**

