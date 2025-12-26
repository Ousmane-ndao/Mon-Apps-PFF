# 📋 Guide de Configuration pour la Production

## 🚀 Configuration du Scheduler Laravel

Le scheduler Laravel doit être configuré pour exécuter automatiquement les tâches planifiées (vérification des paiements, rappels de sessions, etc.).

### Sur Linux/Mac (Serveur)

Ajoutez cette ligne dans le crontab du serveur :

```bash
* * * * * cd /chemin/vers/projet/backend && php artisan schedule:run >> /dev/null 2>&1
```

Pour éditer le crontab :
```bash
crontab -e
```

### Sur Windows (Développement Local)

Pour Windows, vous devez utiliser le Task Scheduler ou une alternative :

#### Option 1 : Utiliser Laravel Scheduler avec une tâche Windows

1. Créez un fichier batch `scheduler.bat` :
```batch
@echo off
cd C:\Users\ousma\Downloads\reatpff\project\backend
php artisan schedule:run
```

2. Configurez une tâche planifiée Windows pour exécuter ce fichier toutes les minutes.

#### Option 2 : Utiliser Laravel Scheduler Service (Recommandé pour développement)

Installez `spatie/laravel-schedule-monitor` ou utilisez une solution comme Laravel Herd/Valet qui gère le scheduler automatiquement.

#### Option 3 : Exécution manuelle (Pour tests)

Pour tester le scheduler manuellement :
```bash
php artisan schedule:run
```

---

## 📧 Configuration Email

### 1. Configuration SMTP (Recommandé)

Dans `backend/.env` :
```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=votre-email@gmail.com
MAIL_PASSWORD=votre-mot-de-passe-app
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=noreply@kaydiague.sn
MAIL_FROM_NAME="Kay diague.sn"
```

### 2. Configuration Mailtrap (Pour développement/test)

```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USERNAME=votre-username-mailtrap
MAIL_PASSWORD=votre-password-mailtrap
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=noreply@kaydiague.sn
MAIL_FROM_NAME="Kay diague.sn"
```

### 3. Configuration SendGrid (Pour production)

```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.sendgrid.net
MAIL_PORT=587
MAIL_USERNAME=apikey
MAIL_PASSWORD=votre-api-key-sendgrid
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=noreply@kaydiague.sn
MAIL_FROM_NAME="Kay diague.sn"
```

### 4. Test d'envoi d'email

Testez l'envoi d'emails avec :
```bash
php artisan tinker
```

Puis :
```php
Mail::raw('Test email', function ($message) {
    $message->to('votre-email@example.com')
            ->subject('Test Email');
});
```

---

## 🔄 Configuration des Queues

### Option 1 : Database Queue (Recommandé pour début)

1. Créez les tables de queue :
```bash
php artisan queue:table
php artisan migrate
```

2. Configurez dans `.env` :
```env
QUEUE_CONNECTION=database
```

3. Démarrez le worker :
```bash
php artisan queue:work
```

### Option 2 : Redis Queue (Recommandé pour production)

1. Installez Redis sur votre serveur

2. Configurez dans `.env` :
```env
QUEUE_CONNECTION=redis
REDIS_HOST=127.0.0.1
REDIS_PASSWORD=null
REDIS_PORT=6379
```

3. Démarrez le worker :
```bash
php artisan queue:work redis
```

### Option 3 : Supervisor (Pour production - Linux)

Supervisor permet de maintenir le worker de queue actif automatiquement.

1. Installez Supervisor :
```bash
sudo apt-get install supervisor
```

2. Créez un fichier de configuration `/etc/supervisor/conf.d/laravel-worker.conf` :
```ini
[program:laravel-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /chemin/vers/projet/backend/artisan queue:work --sleep=3 --tries=3 --max-time=3600
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
user=www-data
numprocs=2
redirect_stderr=true
stdout_logfile=/chemin/vers/projet/backend/storage/logs/worker.log
stopwaitsecs=3600
```

3. Démarrez Supervisor :
```bash
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start laravel-worker:*
```

---

## 🔔 Configuration des Webhooks

### Orange Money

1. Dans le tableau de bord Orange Money, configurez l'URL du webhook :
```
https://votre-domaine.com/api/webhooks/orange-money
```

2. Dans `backend/.env` :
```env
ORANGE_MONEY_API_KEY=votre-api-key
ORANGE_MONEY_SECRET=votre-secret
ORANGE_MONEY_MERCHANT_ID=votre-merchant-id
ORANGE_MONEY_CALLBACK_URL=https://votre-domaine.com/api/webhooks/orange-money
```

### Wave

1. Dans le tableau de bord Wave, configurez l'URL du webhook :
```
https://votre-domaine.com/api/webhooks/wave
```

2. Dans `backend/.env` :
```env
WAVE_API_KEY=votre-api-key
WAVE_API_SECRET=votre-secret
WAVE_BUSINESS_ID=votre-business-id
WAVE_CALLBACK_URL=https://votre-domaine.com/api/webhooks/wave
```

---

## 🧪 Tests des Fonctionnalités

### 1. Test des Notifications Email

1. Créez une réservation en tant qu'élève
2. Vérifiez que le tuteur reçoit un email
3. Confirmez la réservation en tant que tuteur
4. Vérifiez que l'élève et le tuteur reçoivent un email de confirmation

### 2. Test de l'Upload d'Avatar

1. Allez dans Paramètres > Compte
2. Cliquez sur l'icône caméra pour uploader un avatar
3. Vérifiez que l'avatar s'affiche correctement

### 3. Test des Notifications Frontend

1. Créez une réservation
2. Cliquez sur l'icône de notifications dans l'en-tête
3. Vérifiez que la notification apparaît
4. Cliquez sur une notification pour la marquer comme lue

### 4. Test des Rappels de Sessions

1. Créez une session programmée pour demain
2. Attendez que le job de rappel s'exécute (ou exécutez-le manuellement)
3. Vérifiez que les emails de rappel sont envoyés

### 5. Test de la Vérification des Paiements

1. Créez un paiement en attente
2. Exécutez manuellement : `php artisan paiements:verifier`
3. Vérifiez que le statut est mis à jour

---

## 🔍 Commandes Utiles

### Vérifier les Jobs en Queue

```bash
# Voir les jobs en attente
php artisan queue:work --once

# Voir les jobs failed
php artisan queue:failed

# Relancer un job failed
php artisan queue:retry all
```

### Vérifier le Scheduler

```bash
# Lister les tâches planifiées
php artisan schedule:list

# Exécuter le scheduler manuellement
php artisan schedule:run
```

### Vérifier les Logs

```bash
# Voir les logs de l'application
tail -f storage/logs/laravel.log

# Voir les logs du worker
tail -f storage/logs/worker.log
```

---

## ⚠️ Problèmes Courants

### Les emails ne sont pas envoyés

1. Vérifiez la configuration SMTP dans `.env`
2. Vérifiez les logs : `storage/logs/laravel.log`
3. Testez l'envoi d'email avec `php artisan tinker`
4. Vérifiez que le worker de queue est actif

### Les notifications ne s'affichent pas

1. Vérifiez que la migration `notifications` a été exécutée
2. Vérifiez que les événements sont déclenchés
3. Vérifiez les logs du worker
4. Vérifiez la console du navigateur pour les erreurs

### Les rappels ne sont pas envoyés

1. Vérifiez que le scheduler est configuré
2. Vérifiez que les sessions ont le statut `programmee`
3. Vérifiez que les dates des sessions sont correctes
4. Exécutez manuellement : `php artisan schedule:run`

### Les webhooks ne fonctionnent pas

1. Vérifiez que les URLs des webhooks sont correctes
2. Vérifiez que les routes sont accessibles publiquement
3. Vérifiez les logs : `storage/logs/laravel.log`
4. Testez les webhooks avec Postman ou curl

---

## 📝 Notes Importantes

- Le worker de queue doit être actif en permanence pour traiter les notifications
- Le scheduler doit être configuré pour exécuter les tâches planifiées
- Les webhooks doivent être accessibles publiquement (pas de localhost)
- Les emails nécessitent une configuration SMTP valide
- En production, utilisez Supervisor pour maintenir le worker actif
- En production, utilisez Redis pour les queues (plus performant)

---

## 🎯 Prochaines Étapes

1. Configurer le scheduler pour la production
2. Configurer les webhooks avec les services de paiement
3. Tester toutes les fonctionnalités
4. Configurer les logs et le monitoring
5. Déployer en production

---

**Date de création** : $(date)

