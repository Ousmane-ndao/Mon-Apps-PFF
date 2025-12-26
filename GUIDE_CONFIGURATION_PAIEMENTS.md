# 💳 Guide de Configuration des Paiements Réels

## 📋 Vue d'ensemble

Les services de paiement (Orange Money et Wave) sont maintenant prêts à être connectés aux APIs réelles. Par défaut, ils fonctionnent en mode **simulation** si les identifiants API ne sont pas configurés.

---

## 🔧 Configuration

### 1. Ajouter les variables d'environnement

Ajoutez les variables suivantes dans votre fichier `.env` :

```env
# Orange Money
ORANGE_MONEY_API_URL=https://api.orange.com/orange-money-webpay/dev/v1
ORANGE_MONEY_API_KEY=your_api_key_here
ORANGE_MONEY_SECRET=your_secret_here
ORANGE_MONEY_MERCHANT_ID=your_merchant_id_here
ORANGE_MONEY_CALLBACK_URL=https://votre-domaine.com/api/webhooks/orange-money

# Wave
WAVE_API_URL=https://api.wave.com/v1
WAVE_API_KEY=your_api_key_here
WAVE_API_SECRET=your_api_secret_here
WAVE_BUSINESS_ID=your_business_id_here
WAVE_CALLBACK_URL=https://votre-domaine.com/api/webhooks/wave

# Jitsi (optionnel - pour vidéoconférence)
JITSI_BASE_URL=https://meet.jit.si
JITSI_JWT_SECRET=your_jwt_secret_here
```

### 2. Obtenir les identifiants API

#### Orange Money
1. Créer un compte développeur sur [Orange Developer](https://developer.orange.com/)
2. S'inscrire au service Orange Money API
3. Obtenir les identifiants (API Key, Secret, Merchant ID)
4. Configurer l'URL de callback dans le dashboard Orange

#### Wave
1. Créer un compte sur [Wave](https://wave.com/)
2. Accéder à la section API dans le dashboard
3. Créer une application et obtenir les identifiants (API Key, Secret, Business ID)
4. Configurer l'URL de callback dans le dashboard Wave

### 3. Tester en mode sandbox

Avant de passer en production, testez avec les identifiants de sandbox :
- **Orange Money**: Utilisez l'URL de développement : `https://api.orange.com/orange-money-webpay/dev/v1`
- **Wave**: Utilisez l'environnement de test fourni par Wave

### 4. Passer en production

Une fois les tests validés, mettez à jour les URLs :
- **Orange Money**: `https://api.orange.com/orange-money-webpay/v1`
- **Wave**: `https://api.wave.com/v1` (production)

---

## 🔄 Fonctionnement

### Mode Simulation (par défaut)

Si les identifiants API ne sont pas configurés, les services fonctionnent en mode simulation :
- ✅ Les paiements sont "simulés" (aucun vrai paiement)
- ✅ Les webhooks ne fonctionnent pas
- ⚠️ **Ne pas utiliser en production**

### Mode Production

Une fois les identifiants configurés :
- ✅ Les paiements réels sont initiés
- ✅ Les webhooks reçoivent les confirmations
- ✅ Le statut des paiements est vérifié en temps réel

---

## 📡 Webhooks

### Configuration des Webhooks

1. **Orange Money**: Configurez l'URL de callback dans le dashboard Orange :
   ```
   https://votre-domaine.com/api/webhooks/orange-money
   ```

2. **Wave**: Configurez l'URL de callback dans le dashboard Wave :
   ```
   https://votre-domaine.com/api/webhooks/wave
   ```

### Sécurité des Webhooks

⚠️ **Important**: Les webhooks doivent être sécurisés :
- Vérifier la signature des webhooks (à implémenter selon la documentation Orange/Wave)
- Utiliser HTTPS uniquement
- Valider l'origine des requêtes

---

## 🧪 Tests

### Tester un paiement Orange Money

```bash
curl -X POST http://localhost:8000/api/paiements \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type_paiement": "session",
    "reference_id": 1,
    "montant": 5000,
    "methode_paiement": "orange_money",
    "numero_telephone": "+221701234567"
  }'
```

### Tester un paiement Wave

```bash
curl -X POST http://localhost:8000/api/paiements \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type_paiement": "session",
    "reference_id": 1,
    "montant": 5000,
    "methode_paiement": "wave",
    "numero_telephone": "+221701234567"
  }'
```

### Vérifier le statut d'un paiement

```bash
curl -X GET http://localhost:8000/api/paiements/1/statut \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 📝 Notes Importantes

1. **Sécurité**: Ne commitez jamais les identifiants API dans le code source
2. **Logs**: Les logs de paiement sont enregistrés dans `storage/logs/laravel.log`
3. **Simulation**: En mode simulation, tous les paiements retournent "en_cours"
4. **Webhooks**: Les webhooks doivent être accessibles publiquement (utilisez ngrok pour le développement local)

---

## 🔍 Dépannage

### Les paiements ne fonctionnent pas

1. Vérifiez que les identifiants API sont corrects dans `.env`
2. Vérifiez les logs : `tail -f storage/logs/laravel.log`
3. Testez la connexion API avec curl
4. Vérifiez que les URLs de callback sont accessibles publiquement

### Les webhooks ne sont pas reçus

1. Vérifiez que l'URL de callback est correcte dans le dashboard Orange/Wave
2. Vérifiez que votre serveur est accessible publiquement
3. Vérifiez les logs pour voir si les webhooks sont reçus
4. Utilisez ngrok pour tester en local : `ngrok http 8000`

---

**Dernière mise à jour:** 2025-01-11



