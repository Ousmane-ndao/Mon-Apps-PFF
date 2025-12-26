import React, { useState, useEffect } from 'react';
import { FournisseurAuthentification, utiliserAuthentification } from './contexts/ContexteAuthentification';
import EnTeteNavigation from './components/Layout/EnTeteNavigation';
import BarreLateraleNavigation from './components/Layout/BarreLateraleNavigation';
import TableauBordTuteur from './components/TableauBord/TableauBordTuteur';
import TableauBordEleve from './components/TableauBord/TableauBordEleve';
import TableauBordAdmin from './components/Admin/TableauBordAdmin';
import ModulePlanification from './components/Planning/ModulePlanification';
import GestionCours from './components/Cours/GestionCours';
import SystemeMessagerie from './components/Messagerie/SystemeMessagerie';
import GestionFinanciere from './components/Finances/GestionFinanciere';
import VoirToutesSessions from './components/Sessions/VoirToutesSessions';
import TableauBordAnalytique from './components/Statistiques/TableauBordAnalytique';
import ConfigurationCompte from './components/Parametres/ConfigurationCompte';
import FormulaireConnexion from './components/Authentification/FormulaireConnexion';
import FormulaireInscription from './components/Authentification/FormulaireInscription';
import GestionNiveaux from './components/Cours/GestionNiveaux';
import SystemeReservation from './components/Reservations/SystemeReservation';
import SystemeEvaluation from './components/Evaluations/SystemeEvaluation';
import IntegrationPaiementsLocaux from './components/Paiements/IntegrationPaiementsLocaux';
import RechercheTuteurs from './components/Tuteurs/RechercheTuteurs';
import MesEleves from './components/Tuteurs/MesEleves';
import ValidationTuteurs from './components/Admin/ValidationTuteurs';

const ContenuApplication: React.FC = () => {
  const { utilisateurConnecte, connexionEnCours } = utiliserAuthentification();
  const [ongletActif, setOngletActif] = useState('tableau-bord');
  const [menuMobileOuvert, setMenuMobileOuvert] = useState(false);
  const [modeAuthentification, setModeAuthentification] = useState<'connexion' | 'inscription'>('connexion');

  const basculerMenuMobile = () => {
    setMenuMobileOuvert(!menuMobileOuvert);
  };

  const gererChangementOnglet = (nouvelOnglet: string) => {
    setOngletActif(nouvelOnglet);
  };

  // Écouter les événements de navigation personnalisés
  useEffect(() => {
    const handleNavigationEvent = (event: Event) => {
      const customEvent = event as CustomEvent;
      if (customEvent.detail && customEvent.detail.onglet) {
        gererChangementOnglet(customEvent.detail.onglet);
      }
    };

    window.addEventListener('navigation', handleNavigationEvent);
    return () => {
      window.removeEventListener('navigation', handleNavigationEvent);
    };
  }, []);

  if (connexionEnCours) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="flex items-center space-x-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="text-gray-600 font-medium">Chargement...</span>
        </div>
      </div>
    );
  }

  if (!utilisateurConnecte) {
    if (modeAuthentification === 'connexion') {
      return (
        <FormulaireConnexion 
          onBasculerVersInscription={() => setModeAuthentification('inscription')} 
        />
      );
    } else {
      return (
        <FormulaireInscription 
          onBasculerVersConnexion={() => setModeAuthentification('connexion')} 
        />
      );
    }
  }

  const RenduContenuPrincipal = () => {
    // Vérifier les accès selon le rôle
    const role = utilisateurConnecte?.role;
    
    switch (ongletActif) {
      case 'tableau-bord':
        return role === 'admin' ? (
          <TableauBordAdmin onNavigation={gererChangementOnglet} />
        ) : role === 'tuteur' ? (
          <TableauBordTuteur onNavigation={gererChangementOnglet} />
        ) : (
          <TableauBordEleve onNavigation={gererChangementOnglet} />
        );
      case 'planning':
        // Accessible à tous
        return <ModulePlanification onNavigation={gererChangementOnglet} />;
      case 'mes-cours':
        // Accessible à tous (mais les données sont filtrées par rôle dans le backend)
        return <GestionCours onNavigation={gererChangementOnglet} />;
      case 'validation-tuteurs':
        // Seulement pour les admins
        if (role === 'admin') {
          return <ValidationTuteurs />;
        } else {
          gererChangementOnglet('tableau-bord');
          return role === 'tuteur' ? (
            <TableauBordTuteur onNavigation={gererChangementOnglet} />
          ) : (
            <TableauBordEleve onNavigation={gererChangementOnglet} />
          );
        }
      case 'eleves':
        // Pour les tuteurs: Mes Élèves, pour les admins: Utilisateurs, pour les élèves: redirection
        if (role === 'tuteur') {
          return <MesEleves />;
        } else if (role === 'admin') {
          return <MesEleves />; // Admin voit aussi la liste des utilisateurs
        } else {
          // Rediriger vers la recherche de tuteurs pour les élèves
          gererChangementOnglet('recherche-tuteurs');
          return <RechercheTuteurs onNavigation={gererChangementOnglet} />;
        }
      case 'recherche-tuteurs':
        // Seulement pour les élèves
        if (role === 'eleve') {
          return <RechercheTuteurs onNavigation={gererChangementOnglet} />;
        } else {
          // Rediriger vers le tableau de bord
          gererChangementOnglet('tableau-bord');
          return role === 'admin' ? (
            <TableauBordAdmin onNavigation={gererChangementOnglet} />
          ) : (
            <TableauBordTuteur onNavigation={gererChangementOnglet} />
          );
        }
      case 'messages':
        // Accessible à tous
        return <SystemeMessagerie />;
      case 'revenus':
      case 'abonnement':
        // Seulement pour les tuteurs et admins
        if (role === 'tuteur' || role === 'admin') {
          return <GestionFinanciere />;
        } else {
          // Rediriger vers le tableau de bord pour les élèves
          gererChangementOnglet('tableau-bord');
          return <TableauBordEleve onNavigation={gererChangementOnglet} />;
        }
      case 'statistiques':
        // Seulement pour les tuteurs et admins
        if (role === 'tuteur' || role === 'admin') {
          return <TableauBordAnalytique />;
        } else {
          gererChangementOnglet('tableau-bord');
          return <TableauBordEleve onNavigation={gererChangementOnglet} />;
        }
      case 'parametres':
        // Accessible à tous
        return <ConfigurationCompte />;
      case 'toutes-sessions':
        // Accessible à tous (mais les données sont filtrées par rôle dans le backend)
        return <VoirToutesSessions />;
      case 'niveaux-scolaires':
        // Seulement pour les admins
        if (role === 'admin') {
          return <GestionNiveaux />;
        } else {
          gererChangementOnglet('tableau-bord');
          return role === 'tuteur' ? (
            <TableauBordTuteur onNavigation={gererChangementOnglet} />
          ) : (
            <TableauBordEleve onNavigation={gererChangementOnglet} />
          );
        }
      case 'reservations':
        // Accessible à tous (mais les données sont filtrées par rôle dans le backend)
        return <SystemeReservation />;
      case 'evaluations':
        // Accessible à tous (mais les données sont filtrées par rôle dans le backend)
        return <SystemeEvaluation />;
      case 'paiements-locaux':
        // Accessible à tous
        return <IntegrationPaiementsLocaux />;
      default:
        return role === 'admin' ? (
          <TableauBordAdmin onNavigation={gererChangementOnglet} />
        ) : role === 'tuteur' ? (
          <TableauBordTuteur onNavigation={gererChangementOnglet} />
        ) : (
          <TableauBordEleve onNavigation={gererChangementOnglet} />
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <EnTeteNavigation 
        onToggleMenuMobile={basculerMenuMobile}
        menuMobileOuvert={menuMobileOuvert}
      />
      
      <div className="flex min-h-[calc(100vh-4rem)]">
        <BarreLateraleNavigation
          ongletActif={ongletActif}
          onChangementOnglet={gererChangementOnglet}
          ouvert={menuMobileOuvert}
          onToggle={basculerMenuMobile}
        />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-x-hidden">
          <div className="w-full">
            <RenduContenuPrincipal />
          </div>
        </main>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <FournisseurAuthentification>
      <ContenuApplication />
    </FournisseurAuthentification>
  );
};

export default App;