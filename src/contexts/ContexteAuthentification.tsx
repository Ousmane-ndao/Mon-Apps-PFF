import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Utilisateur, Tuteur, Eleve } from '../types';
import { authAPI, api } from '../lib/api';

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
        // Vérifier la validité du token en récupérant le profil
        authAPI.profile()
          .then((response: any) => {
            if (response.success && response.user) {
              setUtilisateurConnecte(response.user);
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
        // Sauvegarder le token et l'utilisateur
        api.setToken(response.token);
        setUtilisateurConnecte(response.user);
        localStorage.setItem('utilisateurConnecte', JSON.stringify(response.user));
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
        // Convertir les spécialités en format attendu
        donneesAPI.langues_enseignees = donneesUtilisateur.langues_enseignees || ['Français'];
        donneesAPI.niveaux_acceptes = donneesUtilisateur.niveaux_acceptes || [];
        
        // Si le frontend envoie 'specialites' (matières), on peut les utiliser
        // mais le backend attend peut-être une autre structure pour les spécialités
        if (donneesUtilisateur.specialites && Array.isArray(donneesUtilisateur.specialites)) {
          // Les spécialités seront gérées séparément via les spécialités tuteurs
          // Pour l'instant, on les ignore dans l'inscription initiale
        }
      }

      // Champs spécifiques aux élèves
      if (donneesUtilisateur.role === 'eleve') {
        donneesAPI.niveau_etudes = donneesUtilisateur.niveau || donneesUtilisateur.niveau_etudes || null;
        donneesAPI.objectifs = donneesUtilisateur.objectifs || null;
        donneesAPI.matieres_preferees = donneesUtilisateur.matieres_preferees || [];
      }

      // Appel API Laravel pour l'inscription
      const response: any = await authAPI.register(donneesAPI);
      
      if (response.success && response.token && response.user) {
        // Sauvegarder le token et l'utilisateur
        api.setToken(response.token);
        setUtilisateurConnecte(response.user);
        localStorage.setItem('utilisateurConnecte', JSON.stringify(response.user));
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
      const message = error.message || 'Erreur lors de l\'inscription';
      throw new Error(message);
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