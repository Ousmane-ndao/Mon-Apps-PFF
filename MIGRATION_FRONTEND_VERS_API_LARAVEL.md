# 🔄 Migration Frontend : Simulation → API Laravel (MySQL)

## 📋 Vue d'Ensemble

Tous les composants frontend doivent maintenant utiliser l'API Laravel au lieu de simulations locales. Le backend utilise MySQL et communique via API REST avec authentification JWT.

---

## 🛠️ Composants à Migrer

### ✅ Déjà Migrés

1. **ContexteAuthentification.tsx** ✅
   - Utilise `authAPI` pour login/register/logout
   - Stocke le token JWT
   - Vérifie le token au chargement

2. **FormulaireConnexion.tsx** ✅
   - Utilise `seConnecter()` du contexte
   - Appelle l'API Laravel

3. **FormulaireInscription.tsx** ✅
   - Utilise `sInscrire()` du contexte
   - Appelle l'API Laravel

### ⏳ À Migrer

#### 1. **RechercheTuteurs.tsx**
**État actuel** : Données simulées dans `useEffect`

**Changement requis** :
```typescript
import { tuteursAPI } from '../../lib/api';

// Remplacer les données simulées par :
useEffect(() => {
  const chargerTuteurs = async () => {
    try {
      setChargement(true);
      const response = await tuteursAPI.list({
        recherche: recherche,
        matiere: filtres.matiere,
        niveau: filtres.niveau,
        tarif_min: filtres.tarifMin,
        tarif_max: filtres.tarifMax,
        note_min: filtres.noteMin
      });
      
      if (response.success && response.tuteurs) {
        setTuteurs(response.tuteurs.data || response.tuteurs);
        setTuteursAffiches(response.tuteurs.data || response.tuteurs);
      }
    } catch (error) {
      console.error('Erreur chargement tuteurs:', error);
    } finally {
      setChargement(false);
    }
  };

  chargerTuteurs();
}, [recherche, filtres]);
```

#### 2. **TableauBordEleve.tsx**
**État actuel** : Statistiques simulées

**Changement requis** :
```typescript
import { sessionsAPI } from '../../lib/api';

// Remplacer les statistiques simulées par :
useEffect(() => {
  const chargerStatistiques = async () => {
    try {
      const response = await sessionsAPI.statistics();
      if (response.success && response.statistiques) {
        // Mapper les données de l'API vers le format attendu
      }
    } catch (error) {
      console.error('Erreur chargement statistiques:', error);
    }
  };

  chargerStatistiques();
}, []);
```

#### 3. **GestionCours.tsx**
**État actuel** : Cours simulés dans `useState`

**Changement requis** :
```typescript
import { coursAPI } from '../../lib/api';

// Remplacer les cours simulés par :
useEffect(() => {
  const chargerCours = async () => {
    try {
      setChargement(true);
      const response = await coursAPI.list({
        recherche: recherche,
        matiere_id: filtreMatiere !== 'tous' ? filtreMatiere : undefined,
        statut: filtreStatut !== 'tous' ? filtreStatut : undefined
      });
      
      if (response.success && response.cours) {
        setCours(response.cours.data || response.cours);
      }
    } catch (error) {
      console.error('Erreur chargement cours:', error);
    } finally {
      setChargement(false);
    }
  };

  chargerCours();
}, [recherche, filtreMatiere, filtreStatut]);

// Pour créer un cours :
const creerCours = async (donneesCours: any) => {
  try {
    const response = await coursAPI.create(donneesCours);
    if (response.success) {
      // Recharger la liste
      chargerCours();
    }
  } catch (error) {
    console.error('Erreur création cours:', error);
  }
};
```

#### 4. **SystemeReservation.tsx**
**État actuel** : Créneaux et réservations simulés

**Changement requis** :
```typescript
import { reservationsAPI, tuteursAPI } from '../../lib/api';

// Charger les créneaux disponibles depuis l'API
useEffect(() => {
  const chargerCreneaux = async () => {
    try {
      // Utiliser l'API pour récupérer les disponibilités des tuteurs
      // ou les réservations existantes
      const response = await reservationsAPI.list({
        statut: 'en_attente'
      });
      
      if (response.success) {
        // Mapper vers le format attendu
      }
    } catch (error) {
      console.error('Erreur chargement créneaux:', error);
    }
  };

  chargerCreneaux();
}, []);

// Pour créer une réservation :
const creerReservation = async (donneesReservation: any) => {
  try {
    const response = await reservationsAPI.create(donneesReservation);
    if (response.success) {
      // Recharger les créneaux
      chargerCreneaux();
    }
  } catch (error) {
    console.error('Erreur création réservation:', error);
  }
};
```

#### 5. **MesEleves.tsx**
**État actuel** : Élèves et sessions simulés

**Changement requis** :
```typescript
import { tuteursAPI, sessionsAPI } from '../../lib/api';

// Charger les élèves depuis l'API
useEffect(() => {
  const chargerEleves = async () => {
    try {
      const response = await tuteursAPI.mesEleves();
      if (response.success && response.eleves) {
        setEleves(response.eleves);
      }
    } catch (error) {
      console.error('Erreur chargement élèves:', error);
    }
  };

  chargerEleves();
}, []);

// Charger les sessions
useEffect(() => {
  const chargerSessions = async () => {
    try {
      const response = await sessionsAPI.list({
        statut: filtreStatut !== 'tous' ? filtreStatut : undefined
      });
      
      if (response.success && response.sessions) {
        setSessions(response.sessions.data || response.sessions);
      }
    } catch (error) {
      console.error('Erreur chargement sessions:', error);
    }
  };

  chargerSessions();
}, [filtreStatut]);
```

#### 6. **IntegrationPaiementsLocaux.tsx**
**État actuel** : Simulation de traitement

**Changement requis** :
```typescript
import { paiementsAPI } from '../../lib/api';

// Remplacer la simulation par :
const traiterPaiement = async (donneesPaiement: any) => {
  try {
    setChargement(true);
    const response = await paiementsAPI.create({
      type_paiement: donneesPaiement.type,
      montant: donneesPaiement.montant,
      methode_paiement: donneesPaiement.methode, // 'orange_money', 'wave', 'stripe'
      numero_telephone: donneesPaiement.telephone,
      reference_id: donneesPaiement.reference_id
    });
    
    if (response.success && response.paiement) {
      // Gérer le paiement initié
      // Vérifier le statut périodiquement
      verifierStatutPaiement(response.paiement.id);
    }
  } catch (error) {
    console.error('Erreur traitement paiement:', error);
    setErreur('Erreur lors du traitement du paiement');
  } finally {
    setChargement(false);
  }
};

// Vérifier le statut d'un paiement
const verifierStatutPaiement = async (paiementId: string) => {
  try {
    const response = await paiementsAPI.get(paiementId);
    if (response.success && response.paiement) {
      // Mettre à jour le statut
      if (response.paiement.statut === 'reussie') {
        // Paiement réussi
      } else if (response.paiement.statut === 'echec') {
        // Paiement échoué
      }
    }
  } catch (error) {
    console.error('Erreur vérification statut:', error);
  }
};
```

#### 7. **ConfigurationCompte.tsx**
**État actuel** : Simulation de sauvegarde

**Changement requis** :
```typescript
import { authAPI, api } from '../../lib/api';

// Sauvegarder les modifications
const sauvegarder = async (donneesModifiees: any) => {
  try {
    setChargement(true);
    // Utiliser l'endpoint de mise à jour du profil
    const response = await api.put('/auth/profile', donneesModifiees);
    
    if (response.success && response.user) {
      // Mettre à jour le contexte d'authentification
      mettreAJourUtilisateur(response.user);
      setMessageSucces('Profil mis à jour avec succès');
    }
  } catch (error) {
    console.error('Erreur sauvegarde profil:', error);
    setErreur('Erreur lors de la sauvegarde');
  } finally {
    setChargement(false);
  }
};
```

---

## 🔧 Pattern Général de Migration

### 1. Importer l'API
```typescript
import { sessionsAPI, coursAPI, tuteursAPI, paiementsAPI } from '../../lib/api';
```

### 2. Remplacer les données simulées
**Avant** :
```typescript
const [donnees, setDonnees] = useState([...]); // Données simulées
```

**Après** :
```typescript
const [donnees, setDonnees] = useState([]);
const [chargement, setChargement] = useState(true);

useEffect(() => {
  const chargerDonnees = async () => {
    try {
      setChargement(true);
      const response = await api.list();
      if (response.success) {
        setDonnees(response.data);
      }
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setChargement(false);
    }
  };

  chargerDonnees();
}, []);
```

### 3. Remplacer les actions simulées
**Avant** :
```typescript
const creer = () => {
  // Simulation locale
  setDonnees([...donnees, nouvelleDonnee]);
};
```

**Après** :
```typescript
const creer = async (donneesNouvelles: any) => {
  try {
    const response = await api.create(donneesNouvelles);
    if (response.success) {
      // Recharger ou mettre à jour localement
      chargerDonnees();
    }
  } catch (error) {
    console.error('Erreur création:', error);
  }
};
```

---

## 📝 Checklist de Migration par Composant

### RechercheTuteurs.tsx
- [ ] Importer `tuteursAPI`
- [ ] Remplacer données simulées par `useEffect` avec appel API
- [ ] Gérer le chargement et les erreurs
- [ ] Adapter le format des données retournées

### TableauBordEleve.tsx
- [ ] Importer `sessionsAPI`
- [ ] Remplacer statistiques simulées par appel API
- [ ] Mapper les données API vers le format UI

### GestionCours.tsx
- [ ] Importer `coursAPI`
- [ ] Remplacer cours simulés par appel API
- [ ] Implémenter CRUD avec API
- [ ] Gérer upload de ressources

### SystemeReservation.tsx
- [ ] Importer `reservationsAPI`
- [ ] Remplacer créneaux simulés par appel API
- [ ] Implémenter création réservation
- [ ] Implémenter confirmation/annulation

### MesEleves.tsx
- [ ] Importer `tuteursAPI` et `sessionsAPI`
- [ ] Remplacer données simulées par appels API
- [ ] Gérer les statistiques par niveau

### IntegrationPaiementsLocaux.tsx
- [ ] Importer `paiementsAPI`
- [ ] Remplacer simulation par appel API réel
- [ ] Implémenter vérification statut
- [ ] Gérer les différentes méthodes de paiement

### ConfigurationCompte.tsx
- [ ] Importer `authAPI` ou `api`
- [ ] Remplacer simulation par appel API
- [ ] Gérer mise à jour profil

---

## 🚀 Avantages de la Migration

1. **Données réelles** : Connexion directe à MySQL via Laravel
2. **Synchronisation** : Tous les utilisateurs voient les mêmes données
3. **Persistance** : Les données sont sauvegardées en base
4. **Sécurité** : Authentification JWT et validation backend
5. **Performance** : Cache et optimisations côté serveur
6. **Scalabilité** : Backend gère la logique métier complexe

---

## ⚠️ Points d'Attention

1. **Format des données** : L'API Laravel retourne peut-être un format différent des simulations
2. **Pagination** : Gérer `response.data` vs `response` selon la structure
3. **Erreurs** : Toujours gérer les erreurs avec try/catch
4. **Chargement** : Afficher des indicateurs de chargement
5. **Cache** : Considérer la mise en cache côté frontend si nécessaire

---

## 📚 Ressources

- **Client API** : `src/lib/api.ts`
- **Documentation API** : `backend/README.md`
- **Endpoints** : Voir `backend/routes/api.php`

---

**Statut** : En cours de migration
**Date** : $(date)

