# 🪟 Guide de Test sur Windows

## 📋 Commandes Windows pour Laravel

### Voir les Logs

Sur Windows, `tail` n'existe pas. Utilisez ces alternatives :

#### Option 1 : Utiliser le fichier batch fourni
```batch
voir-logs.bat
```

#### Option 2 : Utiliser PowerShell
```powershell
Get-Content storage\logs\laravel.log -Wait -Tail 50
```

#### Option 3 : Ouvrir le fichier directement
```batch
notepad storage\logs\laravel.log
```

#### Option 4 : Utiliser type (affiche tout le fichier)
```batch
type storage\logs\laravel.log
```

---

## 🧪 Scripts de Test Fournis

J'ai créé plusieurs scripts batch pour faciliter les tests :

### 1. `tester-scheduler.bat`
Teste le scheduler et affiche les tâches planifiées.

### 2. `tester-paiements.bat`
Teste la vérification des paiements et traite les jobs.

### 3. `demarrer-services.bat`
Démarre le worker de queue et/ou le scheduler.

### 4. `voir-logs.bat`
Affiche les logs Laravel.

---

## 🔍 Comprendre les Messages du Scheduler

### "No scheduled commands are ready to run"

**C'est normal !** Cela signifie que :
- Le scheduler fonctionne correctement
- Aucune tâche n'est due à ce moment précis
- Les tâches sont planifiées pour des moments spécifiques :
  - **Vérification paiements** : Toutes les 5 minutes** (ex: 10:00, 10:05, 10:10...)
  - **Rappels 24h** : Toutes les heures à :00** (ex: 10:00, 11:00, 12:00...)
  - **Rappels 1h** : Toutes les 15 minutes** (ex: 10:00, 10:15, 10:30...)

### Comment tester immédiatement ?

#### Option 1 : Attendre le prochain cycle
Regardez `php artisan schedule:list` pour voir "Next Due: dans X minutes"

#### Option 2 : Exécuter manuellement
```batch
# Vérifier les paiements
php artisan paiements:verifier

# Traiter les jobs
php artisan queue:work --once
```

#### Option 3 : Forcer l'exécution (pour tests)
Modifiez temporairement `backend/app/Console/Kernel.php` pour utiliser `everyMinute()` au lieu de `everyFiveMinutes()` pour tester rapidement.

---

## ✅ Vérifier que Tout Fonctionne

### 1. Vérifier les Jobs en Queue

```batch
# Voir les jobs en attente
php artisan queue:work --once

# Si aucun job n'est traité, c'est normal s'il n'y a pas de notifications en attente
```

### 2. Vérifier les Logs

```batch
# Utiliser le script fourni
voir-logs.bat

# Ou avec PowerShell
Get-Content storage\logs\laravel.log -Tail 100
```

### 3. Tester les Notifications

1. **Créer une réservation** en tant qu'élève
2. **Vérifier les logs** pour voir si l'événement est déclenché
3. **Vérifier la queue** pour voir si le job de notification est créé
4. **Vérifier l'email** (si configuré) ou la table `notifications` dans la base de données

### 4. Tester l'Upload d'Avatar

1. Aller dans **Paramètres > Compte**
2. Cliquer sur l'**icône caméra**
3. Sélectionner une image
4. Vérifier que l'avatar s'affiche

### 5. Tester les Rappels de Sessions

1. **Créer une session** programmée pour demain
2. **Attendre** que le job s'exécute (ou modifier temporairement le scheduler pour `everyMinute()`)
3. **Vérifier les logs** et les emails

---

## 🐛 Dépannage

### Les notifications ne sont pas envoyées

1. **Vérifier que le worker est actif** :
   ```batch
   php artisan queue:work
   ```

2. **Vérifier les jobs failed** :
   ```batch
   php artisan queue:failed
   ```

3. **Vérifier les logs** :
   ```batch
   voir-logs.bat
   ```

4. **Vérifier la configuration email** dans `.env`

### Les rappels ne sont pas envoyés

1. **Vérifier que le scheduler est actif** :
   ```batch
   php artisan schedule:work
   ```

2. **Vérifier les tâches planifiées** :
   ```batch
   php artisan schedule:list
   ```

3. **Exécuter manuellement** :
   ```batch
   php artisan schedule:run
   ```

### Les paiements ne sont pas vérifiés

1. **Vérifier que la commande fonctionne** :
   ```batch
   php artisan paiements:verifier
   ```

2. **Vérifier les logs** pour voir les erreurs

3. **Vérifier que les services Orange Money/Wave sont configurés** (ou en mode simulation)

---

## 📊 Vérifier dans la Base de Données

### Vérifier les Notifications

```sql
SELECT * FROM notifications ORDER BY created_at DESC LIMIT 10;
```

### Vérifier les Paiements

```sql
SELECT id, statut, methode_paiement, montant, created_at 
FROM paiements 
WHERE statut IN ('en_attente', 'en_cours')
ORDER BY created_at DESC;
```

### Vérifier les Sessions

```sql
SELECT id, titre, date_heure_debut, statut 
FROM sessions 
WHERE statut = 'programmee'
AND date_heure_debut BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 25 HOUR)
ORDER BY date_heure_debut;
```

---

## 🎯 Prochaines Étapes

1. **Configurer l'email** dans `.env` pour recevoir les notifications
2. **Tester les fonctionnalités** une par une
3. **Vérifier les logs** pour détecter les erreurs
4. **Continuer avec les fonctionnalités restantes** si tout fonctionne

---

**Note** : Sur Windows, pour un environnement de production, vous devrez utiliser un serveur Linux ou configurer le Task Scheduler Windows pour exécuter `php artisan schedule:run` toutes les minutes.

