# ✅ Guide Complet : Migration Frontend vers API Laravel/MySQL

## 🎯 Objectif

Migrer tous les composants frontend pour utiliser l'API Laravel (MySQL) au lieu de simulations locales.

---

## 🔑 Composant API Central

**Fichier** : `src/lib/api.ts`

**Utilisation** :
```typescript
import { api, authAPI, sessionsAPI, coursAPI, tuteursAPI, reservationsAPI, paiementsAPI } from '../../lib/api';
```

---

## 📋 Composants à Migrer - Liste Complète

### ✅ Déjà Migrés

1. ✅ **ContexteAuthentification.tsx** - Utilise `authAPI`
2. ✅ **FormulaireConnexion.tsx** - Utilise `seConnecter()`
3. ✅ **FormulaireInscription.tsx** - Utilise `sInscrire()`

### ⏳ En Attente de Migration

| Composant | Fichier | API à Utiliser | Priorité |
|-----------|---------|----------------|-----------|
| RechercheTuteurs | `src/components/Tuteurs/RechercheTuteurs.tsx` | `tuteursAPI.list()` | Haute |
| TableauBordEleve | `src/components/TableauBord/TableauBordEleve.tsx` | `sessionsAPI.statistics()` | Haute |
| GestionCours | `src/components/Cours/GestionCours.tsx` | `coursAPI.*` | Haute |
| SystemeReservation | `src/components/Reservations/SystemeReservation.tsx` | `reservationsAPI.*` | Haute |
| MesEleves | `src/components/Tuteurs/MesEleves.tsx` | `tuteursAPI.mesEleves()` | Moyenne |
| IntegrationPaiements | `src/components/Paiements/IntegrationPaiementsLocaux.tsx` | `paiementsAPI.*` | Moyenne |
| ConfigurationCompte | `src/components/Parametres/ConfigurationCompte.tsx` | `authAPI.profile()` | Moyenne |
| VoirToutesSessions | `src/components/Sessions/VoirToutesSessions.tsx` | `sessionsAPI.list()` | Basse |
| SystemeEvaluation | `src/components/Evaluations/SystemeEvaluation.tsx` | `evaluationsAPI.*` | Basse |
| SystemeMessagerie | `src/components/Messagerie/SystemeMessagerie.tsx` | API messages (à créer) | Basse |

---

## 🛠️ Modèle de Migration Standard

### Étape 1 : Importer l'API

```typescript
import { sessionsAPI } from '../../lib/api';
```

### Étape 2 : État Initial

**Avant** :
```typescript
const [donnees, setDonnees] = useState([/* données simulées */]);
```

**Après** :
```typescript
const [donnees, setDonnees] = useState([]);
const [chargement, setChargement] = useState(true);
const [erreur, setErreur] = useState('');
```

### Étape 3 : Chargement des Données

```typescript
useEffect(() => {
  const chargerDonnees = async () => {
    try {
      setChargement(true);
      setErreur('');
      
      const response = await sessionsAPI.list({
        // Paramètres de filtrage
        statut: 'programmee',
        date_debut: dateDebut,
      });
      
      if (response.success) {
        // Adapter selon la structure de réponse
        const liste = response.sessions?.data || response.sessions || [];
        setDonnees(liste);
      } else {
        setErreur(response.message || 'Erreur lors du chargement');
      }
    } catch (error: any) {
      console.error('Erreur:', error);
      setErreur(error.message || 'Erreur lors du chargement des données');
    } finally {
      setChargement(false);
    }
  };

  chargerDonnees();
}, [/* dépendances */]);
```

### Étape 4 : Actions CRUD

#### Créer
```typescript
const creer = async (nouvellesDonnees: any) => {
  try {
    setChargement(true);
    const response = await sessionsAPI.create(nouvellesDonnees);
    
    if (response.success) {
      // Option 1: Recharger toutes les données
      chargerDonnees();
      
      // Option 2: Ajouter localement
      setDonnees([...donnees, response.session]);
    }
  } catch (error) {
    console.error('Erreur création:', error);
  } finally {
    setChargement(false);
  }
};
```

#### Modifier
```typescript
const modifier = async (id: string, donneesModifiees: any) => {
  try {
    setChargement(true);
    const response = await sessionsAPI.update(id, donneesModifiees);
    
    if (response.success) {
      // Mettre à jour localement
      setDonnees(donnees.map(d => d.id === id ? response.session : d));
    }
  } catch (error) {
    console.error('Erreur modification:', error);
  } finally {
    setChargement(false);
  }
};
```

#### Supprimer
```typescript
const supprimer = async (id: string) => {
  try {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ?')) return;
    
    setChargement(true);
    const response = await sessionsAPI.delete(id);
    
    if (response.success) {
      // Retirer de la liste
      setDonnees(donnees.filter(d => d.id !== id));
    }
  } catch (error) {
    console.error('Erreur suppression:', error);
  } finally {
    setChargement(false);
  }
};
```

### Étape 5 : Affichage du Chargement

```typescript
{chargement && (
  <div className="flex justify-center items-center p-8">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
  </div>
)}

{erreur && (
  <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
    <p className="text-red-600 text-sm">{erreur}</p>
  </div>
)}
```

---

## 🔄 Exemple Complet : RechercheTuteurs.tsx

```typescript
import React, { useState, useEffect } from 'react';
import { tuteursAPI } from '../../lib/api';

const RechercheTuteurs: React.FC = () => {
  const [tuteurs, setTuteurs] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [recherche, setRecherche] = useState('');
  const [filtres, setFiltres] = useState({
    matiere: '',
    niveau: '',
    tarifMin: 0,
    tarifMax: 50000,
    noteMin: 0,
  });

  useEffect(() => {
    const chargerTuteurs = async () => {
      try {
        setChargement(true);
        
        const params: any = {};
        if (recherche) params.recherche = recherche;
        if (filtres.matiere) params.matiere = filtres.matiere;
        if (filtres.niveau) params.niveau = filtres.niveau;
        if (filtres.tarifMin) params.tarif_min = filtres.tarifMin;
        if (filtres.tarifMax) params.tarif_max = filtres.tarifMax;
        if (filtres.noteMin) params.note_min = filtres.noteMin;

        const response = await tuteursAPI.list(params);
        
        if (response.success) {
          const liste = response.tuteurs?.data || response.tuteurs || [];
          setTuteurs(liste);
        }
      } catch (error) {
        console.error('Erreur chargement tuteurs:', error);
      } finally {
        setChargement(false);
      }
    };

    // Debounce pour la recherche
    const timeoutId = setTimeout(chargerTuteurs, 300);
    return () => clearTimeout(timeoutId);
  }, [recherche, filtres]);

  return (
    <div>
      {chargement && <div>Chargement...</div>}
      {tuteurs.map(tuteur => (
        <div key={tuteur.id}>{/* Afficher tuteur */}</div>
      ))}
    </div>
  );
};
```

---

## ✅ Checklist Finale

Pour chaque composant à migrer :

- [ ] Importer les APIs nécessaires depuis `src/lib/api.ts`
- [ ] Remplacer les données simulées par `useState([])`
- [ ] Ajouter `useEffect` pour charger les données depuis l'API
- [ ] Implémenter les actions CRUD avec les APIs
- [ ] Gérer les états de chargement et d'erreur
- [ ] Adapter le format des données si nécessaire
- [ ] Tester avec le backend Laravel
- [ ] Gérer les cas d'erreur (réseau, authentification, etc.)
- [ ] Ajouter des indicateurs visuels (chargement, erreurs)
- [ ] Optimiser les requêtes (debounce, cache si nécessaire)

---

## 🎉 Résultat Final

Une fois la migration terminée :
- ✅ Tous les composants utilisent l'API Laravel
- ✅ Les données proviennent de MySQL
- ✅ Synchronisation en temps réel
- ✅ Authentification JWT fonctionnelle
- ✅ Gestion d'erreurs complète

---

**Pour migrer un composant**, suivez le modèle ci-dessus et adaptez selon les besoins spécifiques du composant.

