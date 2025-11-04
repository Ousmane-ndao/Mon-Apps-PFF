import React, { useState } from 'react';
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
    switch (ongletActif) {
      case 'tableau-bord':
        return utilisateurConnecte.role === 'admin' ? (
          <TableauBordAdmin onNavigation={gererChangementOnglet} />
        ) : utilisateurConnecte.role === 'tuteur' ? (
          <TableauBordTuteur onNavigation={gererChangementOnglet} />
        ) : (
          <TableauBordEleve onNavigation={gererChangementOnglet} />
        );
      case 'planning':
        return <ModulePlanification onNavigation={gererChangementOnglet} />;
      case 'mes-cours':
        return <GestionCours />;
      case 'eleves':
      case 'recherche-tuteurs':
        return utilisateurConnecte.role === 'tuteur' ? (
          <MesEleves />
        ) : (
          <RechercheTuteurs onNavigation={gererChangementOnglet} />
        );
      case 'messages':
        return <SystemeMessagerie />;
      case 'revenus':
      case 'abonnement':
        return <GestionFinanciere />;
      case 'statistiques':
        return <TableauBordAnalytique />;
      case 'parametres':
        return <ConfigurationCompte />;
      case 'toutes-sessions':
        return <VoirToutesSessions />;
      case 'niveaux-scolaires':
        return <GestionNiveaux />;
      case 'reservations':
        return <SystemeReservation />;
      case 'evaluations':
        return <SystemeEvaluation />;
      case 'paiements-locaux':
        return <IntegrationPaiementsLocaux />;
      default:
        return utilisateurConnecte.role === 'admin' ? (
          <TableauBordAdmin onNavigation={gererChangementOnglet} />
        ) : utilisateurConnecte.role === 'tuteur' ? (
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
      
      <div className="flex">
        <BarreLateraleNavigation
          ongletActif={ongletActif}
          onChangementOnglet={gererChangementOnglet}
          ouvert={menuMobileOuvert}
          onToggle={basculerMenuMobile}
        />
        
        <main className="flex-1 md:ml-64 p-4">
          <div className="max-w-7xl mx-auto">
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