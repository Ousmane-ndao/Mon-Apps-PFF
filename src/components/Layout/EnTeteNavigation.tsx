import React, { useState, useEffect } from 'react';
import { Bell, User, LogOut, Search, Menu, X } from 'lucide-react';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import NotificationCenter from '../Notifications/NotificationCenter';
import { notificationsAPI } from '../../lib/api';

interface EnTeteNavigationProps {
  onToggleMenuMobile: () => void;
  menuMobileOuvert: boolean;
}

const EnTeteNavigation: React.FC<EnTeteNavigationProps> = ({ 
  onToggleMenuMobile, 
  menuMobileOuvert 
}) => {
  const { utilisateurConnecte, seDeconnecter } = utiliserAuthentification();
  const [menuProfilOuvert, setMenuProfilOuvert] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [notificationsOuvert, setNotificationsOuvert] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (utilisateurConnecte) {
      chargerUnreadCount();
      // Rafraîchir toutes les 30 secondes
      const interval = setInterval(() => {
        chargerUnreadCount();
      }, 30000);

      return () => clearInterval(interval);
    }
  }, [utilisateurConnecte]);

  const chargerUnreadCount = async () => {
    try {
      const response = await notificationsAPI.unreadCount();
      if (response.success) {
        setUnreadCount(response.count || 0);
      }
    } catch (error: any) {
      console.error('Erreur chargement nombre notifications:', error);
    }
  };

  const gererDeconnexion = () => {
    seDeconnecter();
    setMenuProfilOuvert(false);
  };

  return (
    <header className="bg-white shadow-lg border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo et menu mobile */}
          <div className="flex items-center">
            <button
              onClick={onToggleMenuMobile}
              className="md:hidden p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
            >
              {menuMobileOuvert ? <X size={24} /> : <Menu size={24} />}
            </button>
            <div className="flex-shrink-0 flex items-center ml-2 md:ml-0">
              <h1 className="text-2xl font-bold text-blue-600">
                Kay diague<span className="text-orange-500">.sn</span>
              </h1>
            </div>
          </div>

          {/* Barre de recherche */}
          <div className="hidden md:flex flex-1 max-w-lg mx-8">
            <div className="relative w-full">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Rechercher des tuteurs ou matières..."
              />
            </div>
          </div>

          {/* Actions utilisateur */}
          <div className="flex items-center space-x-4">
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotificationsOuvert(!notificationsOuvert)}
                className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-colors"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 block h-5 w-5 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Centre de notifications */}
              {notificationsOuvert && (
                <div className="absolute right-0 mt-2 z-50">
                  <NotificationCenter
                    onClose={() => {
                      setNotificationsOuvert(false);
                      chargerUnreadCount();
                    }}
                  />
                </div>
              )}
            </div>

            {/* Menu profil */}
            <div className="relative">
              <button
                onClick={() => setMenuProfilOuvert(!menuProfilOuvert)}
                className="flex items-center space-x-2 p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                {utilisateurConnecte?.avatar ? (
                  <img
                    src={utilisateurConnecte.avatar}
                    alt="Avatar"
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-8 w-8 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-semibold">
                      {utilisateurConnecte?.prenom[0]}{utilisateurConnecte?.nom[0]}
                    </span>
                  </div>
                )}
                <span className="hidden md:block text-sm font-medium">
                  {utilisateurConnecte?.prenom} {utilisateurConnecte?.nom}
                </span>
              </button>

              {/* Menu déroulant profil */}
              {menuProfilOuvert && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-sm font-medium text-gray-900">
                      {utilisateurConnecte?.prenom} {utilisateurConnecte?.nom}
                    </p>
                    <p className="text-sm text-gray-500">{utilisateurConnecte?.email}</p>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium mt-2 ${
                      utilisateurConnecte?.role === 'admin' 
                        ? 'bg-purple-100 text-purple-800' 
                        : utilisateurConnecte?.role === 'tuteur' 
                        ? 'bg-blue-100 text-blue-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {utilisateurConnecte?.role === 'admin' 
                        ? 'Admin' 
                        : utilisateurConnecte?.role === 'tuteur' 
                        ? 'Tuteur' 
                        : 'Élève'}
                    </span>
                  </div>
                  <button
                    onClick={() => setMenuProfilOuvert(false)}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2"
                  >
                    <User size={16} />
                    <span>Mon Profil</span>
                  </button>
                  <button
                    onClick={gererDeconnexion}
                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center space-x-2"
                  >
                    <LogOut size={16} />
                    <span>Se Déconnecter</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Barre de recherche mobile */}
        <div className="md:hidden pb-3">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Rechercher..."
            />
          </div>
        </div>
      </div>
    </header>
  );
};

export default EnTeteNavigation;