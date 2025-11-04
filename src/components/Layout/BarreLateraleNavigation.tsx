import React from 'react';
import { Home, Calendar, BookOpen, Users, MessageSquare, CreditCard, Settings, BarChart3, GraduationCap, Clock, Star, Smartphone } from 'lucide-react';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';

interface BarreLateraleNavigationProps {
  ongletActif: string;
  onChangementOnglet: (onglet: string) => void;
  ouvert: boolean;
  onToggle: () => void;
}

const BarreLateraleNavigation: React.FC<BarreLateraleNavigationProps> = ({
  ongletActif,
  onChangementOnglet,
  ouvert,
  onToggle
}) => {
  const { utilisateurConnecte } = utiliserAuthentification();

  const elementsMenuTuteur = [
    { id: 'tableau-bord', nom: 'Tableau de Bord', icone: Home },
    { id: 'planning', nom: 'Planning', icone: Calendar },
    { id: 'mes-cours', nom: 'Mes Cours', icone: BookOpen },
    { id: 'eleves', nom: 'Mes Élèves', icone: Users },
    { id: 'messages', nom: 'Messages', icone: MessageSquare },
    { id: 'revenus', nom: 'Revenus', icone: CreditCard },
    { id: 'statistiques', nom: 'Statistiques', icone: BarChart3 },
    { id: 'toutes-sessions', nom: 'Toutes les Sessions', icone: Calendar },
    { id: 'niveaux-scolaires', nom: 'Niveaux Scolaires', icone: GraduationCap },
    { id: 'reservations', nom: 'Réservations', icone: Clock },
    { id: 'evaluations', nom: 'Évaluations', icone: Star },
    { id: 'paiements-locaux', nom: 'Paiements Locaux', icone: Smartphone },
    { id: 'parametres', nom: 'Paramètres', icone: Settings },
  ];

  const elementsMenuEleve = [
    { id: 'tableau-bord', nom: 'Tableau de Bord', icone: Home },
    { id: 'reservations', nom: 'Réserver une Session', icone: Clock },
    { id: 'recherche-tuteurs', nom: 'Trouver un Tuteur', icone: Users },
    { id: 'toutes-sessions', nom: 'Mes Sessions', icone: Calendar },
    { id: 'mes-cours', nom: 'Mes Cours', icone: BookOpen },
    { id: 'planning', nom: 'Planning', icone: Calendar },
    { id: 'messages', nom: 'Messages', icone: MessageSquare },
    { id: 'evaluations', nom: 'Mes Avis', icone: Star },
    { id: 'abonnement', nom: 'Mon Abonnement', icone: CreditCard },
    { id: 'paiements-locaux', nom: 'Paiements', icone: Smartphone },
    { id: 'parametres', nom: 'Paramètres', icone: Settings },
  ];

  const elementsMenuAdmin = [
    { id: 'tableau-bord', nom: 'Tableau de Bord', icone: Home },
    { id: 'planning', nom: 'Planning Global', icone: Calendar },
    { id: 'mes-cours', nom: 'Gestion Cours', icone: BookOpen },
    { id: 'eleves', nom: 'Utilisateurs', icone: Users },
    { id: 'messages', nom: 'Messages', icone: MessageSquare },
    { id: 'revenus', nom: 'Finances', icone: CreditCard },
    { id: 'statistiques', nom: 'Analytics', icone: BarChart3 },
    { id: 'toutes-sessions', nom: 'Toutes Sessions', icone: Calendar },
    { id: 'niveaux-scolaires', nom: 'Niveaux Scolaires', icone: GraduationCap },
    { id: 'evaluations', nom: 'Tous les Avis', icone: Star },
    { id: 'paiements-locaux', nom: 'Paiements Locaux', icone: Smartphone },
    { id: 'parametres', nom: 'Paramètres', icone: Settings },
  ];

  const elementsMenu = utilisateurConnecte?.role === 'admin' ? elementsMenuAdmin :
                      utilisateurConnecte?.role === 'tuteur' ? elementsMenuTuteur : elementsMenuEleve;

  return (
    <>
      {/* Overlay pour mobile */}
      {ouvert && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={onToggle}
        />
      )}

      {/* Barre latérale */}
      <nav className={`
        fixed left-0 top-16 h-[calc(100vh-4rem)] bg-white border-r border-gray-200 z-50 
        transform transition-transform duration-300 ease-in-out
        ${ouvert ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        w-64 md:relative md:top-0 md:h-full md:z-auto
      `}>
        <div className="flex flex-col h-full">
          {/* Informations utilisateur */}
          <div className="p-3 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-200">
            <div className="flex items-center space-x-2">
              {utilisateurConnecte?.avatar ? (
                <img
                  src={utilisateurConnecte.avatar}
                  alt="Avatar"
                  className="h-10 w-10 rounded-full object-cover border-2 border-white shadow-sm"
                />
              ) : (
                <div className="h-10 w-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shadow-sm">
                  <span className="text-white text-base font-semibold">
                    {utilisateurConnecte?.prenom[0]}{utilisateurConnecte?.nom[0]}
                  </span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">
                  {utilisateurConnecte?.prenom} {utilisateurConnecte?.nom}
                </p>
                <p className={`text-xs font-medium px-2 py-1 rounded-full inline-block mt-1 ${
                  utilisateurConnecte?.role === 'admin' 
                    ? 'bg-purple-100 text-purple-700' 
                    : utilisateurConnecte?.role === 'tuteur' 
                    ? 'bg-blue-100 text-blue-700' 
                    : 'bg-green-100 text-green-700'
                }`}>
                  {utilisateurConnecte?.role === 'admin' 
                    ? 'Admin' 
                    : utilisateurConnecte?.role === 'tuteur' 
                    ? 'Tuteur' 
                    : 'Élève'}
                </p>
              </div>
            </div>
          </div>

          {/* Menu de navigation */}
          <div className="flex-1 overflow-y-auto py-2">
            <ul className="space-y-0.5 px-2">
              {elementsMenu.map((element) => {
                const Icone = element.icone;
                const actif = ongletActif === element.id;
                
                return (
                  <li key={element.id}>
                    <button
                      onClick={() => {
                        onChangementOnglet(element.id);
                        if (window.innerWidth < 768) {
                          onToggle();
                        }
                      }}
                      className={`
                        w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-200
                        ${actif 
                          ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-500 shadow-sm' 
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                        }
                      `}
                    >
                      <Icone size={18} className={`flex-shrink-0 ${actif ? 'text-blue-600' : ''}`} />
                      <span className="truncate">{element.nom}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Pied de page */}
          <div className="p-2 border-t border-gray-200">
            <div className="text-center text-xs text-gray-500">
              <p className="font-semibold text-blue-600">Kay diague.sn</p>
              <p>Plateforme de tutorat</p>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
};

export default BarreLateraleNavigation;