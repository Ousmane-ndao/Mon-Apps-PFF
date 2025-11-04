# 📘 Comment Se Connecter en tant qu'Admin - Guide Simple

## 🎯 Ce que vous devez faire en 2 étapes

### ÉTAPE 1 : Créer le compte admin dans la base de données

**Option A - Méthode automatique (RECOMMANDÉE) :**
1. Trouvez le fichier `CREER_ADMIN.bat` dans votre projet
2. Double-cliquez dessus
3. Si demandé, tapez le mot de passe de MySQL (celui que vous utilisez pour MySQL)
4. Appuyez sur Entrée
5. ✅ C'est fait ! Le compte admin est créé

**Option B - Méthode manuelle :**
1. Ouvrez l'invite de commande (cmd)
2. Tapez : `mysql -u root -p kaydiagueteam < CREER_ADMIN.sql`
3. Entrez votre mot de passe MySQL
4. Appuyez sur Entrée
5. ✅ C'est fait !

---

### ÉTAPE 2 : Se connecter avec le compte admin

1. Ouvrez votre application (frontend) dans le navigateur
2. Sur la page de connexion, entrez :
   - **Email :** `admin@kaydiague.sn`
   - **Mot de passe :** `password`
3. Cliquez sur "Se Connecter"
4. ✅ Vous êtes maintenant connecté en tant qu'admin !

---

## ❓ Questions fréquentes

### Q1 : Où est le fichier CREER_ADMIN.bat ?
**R :** Il est dans le dossier principal de votre projet, au même endroit que `DEMARRER_FRONTEND.bat`

### Q2 : Je ne connais pas le mot de passe MySQL
**R :** C'est le mot de passe que vous avez utilisé quand vous avez installé MySQL. Si vous ne le connaissez pas :
- Essayez de laisser vide (appuyez juste sur Entrée)
- Ou demandez à la personne qui a configuré MySQL

### Q3 : J'ai une erreur quand j'exécute le script
**R :** Vérifiez que :
- MySQL est installé et fonctionne
- La base de données `kaydiagueteam` existe
- Vous avez les droits pour créer des utilisateurs

### Q4 : Le mot de passe "password" ne fonctionne pas
**R :** Vérifiez que :
- Vous avez bien exécuté le script `CREER_ADMIN.bat` ou `CREER_ADMIN.sql`
- L'email est exactement : `admin@kaydiague.sn` (sans espaces)
- Le mot de passe est : `password` (tout en minuscules)

### Q5 : Je veux changer le mot de passe admin
**R :** C'est recommandé ! Après votre première connexion, vous pourrez le changer dans les paramètres de votre compte.

---

## 🔍 Vérifier que l'admin existe

Pour vérifier que le compte admin a bien été créé :

1. Ouvrez MySQL (ou phpMyAdmin)
2. Connectez-vous
3. Sélectionnez la base `kaydiagueteam`
4. Exécutez cette commande SQL :
   ```sql
   SELECT * FROM users WHERE role = 'admin';
   ```
5. Vous devriez voir un utilisateur avec l'email `admin@kaydiague.sn`

---

## 📝 Résumé en 3 points

1. **Double-cliquez sur** `CREER_ADMIN.bat`
2. **Connectez-vous avec** :
   - Email : `admin@kaydiague.sn`
   - Mot de passe : `password`
3. **C'est tout !** 🎉

---

## 🆘 Besoin d'aide ?

Si vous avez encore des problèmes :
1. Vérifiez que le backend Laravel est démarré (`php artisan serve`)
2. Vérifiez que le frontend est démarré (`npm run dev`)
3. Vérifiez que la base de données MySQL est active
4. Relisez les messages d'erreur dans la console

