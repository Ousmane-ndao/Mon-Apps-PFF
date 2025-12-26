import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Utilisateur, Tuteur, Eleve } from '../types';
import { authAPI, api } from '../lib/api';

// Helper pour convertir les URLs relatives en URLs absolues
const normaliserUrlAvatar = (avatarUrl: string | null | undefined): string | undefined => {
  if (!avatarUrl) return undefined;
  // Si c'est déjà une URL complète (http:// ou https://), la retourner telle quelle
  if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://')) {
    return avatarUrl;
  }
  // Sinon, ajouter le domaine de l'API
  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
  const API_DOMAIN = API_BASE.replace('/api', '');
  // S'assurer que l'URL commence par /
  const cleanUrl = avatarUrl.startsWith('/') ? avatarUrl : `/${avatarUrl}`;
  return `${API_DOMAIN}${cleanUrl}`;
};

interface ContexteAuthentificationType {
  utilisateurConnecte: Utilisateur | null;
  connexionEnCours: boolean;
  seConnecter: (email: string, motDePasse: string) => Promise<void>;
  sInscrire: (donneesUtilisateur: any) => Promise<void>;
  seDeconnecter: () => void;
  mettreAJourUtilisateur: (donneesUtilisateur: Partial<Utilisateur>) => void;
}

const ContexteAuthentification = createContext<ContexteAuthentificationType | undefined>(undefined);

export const FournisseurAuthentification = ({ children }: { children: ReactNode }) => {
  const [utilisateurConnecte, setUtilisateurConnecte] = useState<Utilisateur | null>(null);
  const [connexionEnCours, setConnexionEnCours] = useState(true);

  useEffect(() => {
    // Vérifier si l'utilisateur est déjà connecté (token existant)
    const token = localStorage.getItem('auth_token');
    const utilisateurStocke = localStorage.getItem('utilisateurConnecte');
    
    if (token && utilisateurStocke) {
      try {
        // Charger temporairement l'utilisateur depuis localStorage avec avatar normalisé
        try {
          const userFromStorage = JSON.parse(utilisateurStocke);
          if (userFromStorage && !userFromStorage.avatar && userFromStorage.avatar_url) {
            userFromStorage.avatar = normaliserUrlAvatar(userFromStorage.avatar_url);
            setUtilisateurConnecte(userFromStorage);
          }
        } catch (e) {
          // Ignorer les erreurs de parsing
        }
        
        // Vérifier la validité du token en récupérant le profil
        authAPI.profile()
          .then((response: any) => {
            if (response.success && response.user) {
              // Mapper avatar_url vers avatar pour compatibilité et normaliser l'URL
              const user = {
                ...response.user,
                avatar: normaliserUrlAvatar(response.user.avatar_url || response.user.avatar)
              };
              setUtilisateurConnecte(user);
              api.setToken(token);
            } else {
              // Token invalide, nettoyer silencieusement
              localStorage.removeItem('auth_token');
              localStorage.removeItem('utilisateurConnecte');
              api.setToken(null);
            }
          })
          .catch((error: any) => {
            // Nettoyer silencieusement sans afficher d'erreur au chargement
            // Le rafraîchissement automatique sera géré par le client API lors des requêtes
            localStorage.removeItem('auth_token');
            localStorage.removeItem('utilisateurConnecte');
            api.setToken(null);
          })
          .finally(() => {
            setConnexionEnCours(false);
          });
      } catch (error) {
        setConnexionEnCours(false);
      }
    } else {
      setConnexionEnCours(false);
    }
  }, []);

  const seConnecter = async (email: string, motDePasse: string) => {
    setConnexionEnCours(true);
    try {
      // Appel API Laravel pour la connexion
      const response: any = await authAPI.login(email, motDePasse);
      
      if (response.success && response.token && response.user) {
        // Mapper avatar_url vers avatar pour compatibilité et normaliser l'URL
        const user = {
          ...response.user,
          avatar: normaliserUrlAvatar(response.user.avatar_url || response.user.avatar)
        };
        // Sauvegarder le token et l'utilisateur
        api.setToken(response.token);
        setUtilisateurConnecte(user);
        localStorage.setItem('utilisateurConnecte', JSON.stringify(user));
      } else {
        throw new Error(response.message || 'Erreur lors de la connexion');
      }
    } catch (error: any) {
      const message = error.message || 'Erreur lors de la connexion';
      throw new Error(message);
    } finally {
      setConnexionEnCours(false);
    }
  };

  const sInscrire = async (donneesUtilisateur: any) => {
    setConnexionEnCours(true);
    try {
      // Mapper les données du formulaire vers le format attendu par l'API
      const donneesAPI: any = {
        nom: donneesUtilisateur.nom,
        prenom: donneesUtilisateur.prenom,
        email: donneesUtilisateur.email,
        telephone: donneesUtilisateur.telephone || null,
        password: donneesUtilisateur.motDePasse || donneesUtilisateur.password,
        password_confirmation: donneesUtilisateur.confirmerMotDePasse || donneesUtilisateur.password_confirmation,
        role: donneesUtilisateur.role,
      };

      // Champs spécifiques aux tuteurs
      if (donneesUtilisateur.role === 'tuteur') {
        donneesAPI.presentation = donneesUtilisateur.presentation || null;
        donneesAPI.experience = donneesUtilisateur.experience || null;
        // S'assurer que langues_enseignees et niveaux_acceptes sont toujours des tableaux
        donneesAPI.langues_enseignees = Array.isArray(donneesUtilisateur.langues_enseignees) 
          ? donneesUtilisateur.langues_enseignees 
          : (donneesUtilisateur.langues_enseignees ? [donneesUtilisateur.langues_enseignees] : ['Français']);
        donneesAPI.niveaux_acceptes = Array.isArray(donneesUtilisateur.niveaux_acceptes) 
          ? donneesUtilisateur.niveaux_acceptes 
          : (donneesUtilisateur.niveaux_acceptes ? [donneesUtilisateur.niveaux_acceptes] : []);
        
        // Informations professionnelles (optionnelles)
        donneesAPI.profession = donneesUtilisateur.profession || null;
        donneesAPI.formation_academique = donneesUtilisateur.formationAcademique || null;
        donneesAPI.competences_techniques = donneesUtilisateur.competencesTechniques || null;
      }

      // Champs spécifiques aux élèves
      if (donneesUtilisateur.role === 'eleve') {
        donneesAPI.niveau_etudes = donneesUtilisateur.niveau || donneesUtilisateur.niveau_etudes || null;
        donneesAPI.objectifs = donneesUtilisateur.objectifs || null;
        donneesAPI.matieres_preferees = donneesUtilisateur.matieres_preferees || [];
      }

      // Appel API Laravel pour l'inscription
      // Si c'est un tuteur avec des fichiers, utiliser registerWithFiles
      let response: any;
      if (donneesUtilisateur.role === 'tuteur' && (donneesUtilisateur.cvFile || donneesUtilisateur.pieceIdentiteFile)) {
        response = await authAPI.registerWithFiles(
          donneesAPI,
          donneesUtilisateur.cvFile,
          donneesUtilisateur.pieceIdentiteFile
        );
      } else {
        response = await authAPI.register(donneesAPI);
      }
      
      if (response.success && response.token && response.user) {
        // Mapper avatar_url vers avatar pour compatibilité et normaliser l'URL
        const user = {
          ...response.user,
          avatar: normaliserUrlAvatar(response.user.avatar_url || response.user.avatar)
        };
        // Sauvegarder le token et l'utilisateur
        api.setToken(response.token);
        setUtilisateurConnecte(user);
        localStorage.setItem('utilisateurConnecte', JSON.stringify(user));
      } else {
        throw new Error(response.message || 'Erreur lors de l\'inscription');
      }
    } catch (error: any) {
      // Gérer les erreurs de validation
      if (error.response?.data?.errors) {
        const errors = error.response.data.errors;
        const firstError = Object.values(errors)[0];
        const message = Array.isArray(firstError) ? firstError[0] : firstError;
        throw new Error(message || 'Erreur de validation');
      }
      // Afficher l'erreur détaillée si disponible
      const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message || 'Erreur lors de l\'inscription';
      console.error('Erreur d\'inscription détaillée:', error.response?.data);
      throw new Error(errorMessage);
    } finally {
      setConnexionEnCours(false);
    }
  };

  const seDeconnecter = async () => {
    try {
      // Appel API Laravel pour la déconnexion
      await authAPI.logout();
    } catch (error) {
      // Même en cas d'erreur, nettoyer côté client
      console.error('Erreur lors de la déconnexion:', error);
    } finally {
      // Nettoyer le token et l'utilisateur
      api.setToken(null);
      setUtilisateurConnecte(null);
      localStorage.removeItem('utilisateurConnecte');
    }
  };

  const mettreAJourUtilisateur = (donneesUtilisateur: Partial<Utilisateur>) => {
    if (utilisateurConnecte) {
      const utilisateurMisAJour = { ...utilisateurConnecte, ...donneesUtilisateur };
      setUtilisateurConnecte(utilisateurMisAJour);
      localStorage.setItem('utilisateurConnecte', JSON.stringify(utilisateurMisAJour));
    }
  };

  const valeur = {
    utilisateurConnecte,
    connexionEnCours,
    seConnecter,
    sInscrire,
    seDeconnecter,
    mettreAJourUtilisateur,
  };

  return (
    <ContexteAuthentification.Provider value={valeur}>
      {children}
    </ContexteAuthentification.Provider>
  );
};

export const utiliserAuthentification = () => {
  const contexte = useContext(ContexteAuthentification);
  if (contexte === undefined) {
    throw new Error('utiliserAuthentification doit être utilisé dans un FournisseurAuthentification');
  }
  return contexte;
};