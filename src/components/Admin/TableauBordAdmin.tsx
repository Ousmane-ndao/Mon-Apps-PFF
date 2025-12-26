import React, { useState, useEffect } from 'react';
import { Users, BookOpen, DollarSign, TrendingUp, AlertTriangle, CheckCircle, XCircle, Eye, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { adminAPI } from '../../lib/api';

interface TableauBordAdminProps {
  onNavigation?: (onglet: string) => void;
}

const TableauBordAdmin: React.FC<TableauBordAdminProps> = ({ onNavigation }) => {
  const naviguerVers = (onglet: string) => {
    if (onNavigation) {
      onNavigation(onglet);
    } else {
      window.dispatchEvent(new CustomEvent('navigation', { detail: { onglet } }));
    }
  };

  const [statistiques, setStatistiques] = useState({
    utilisateursTotal: 0,
    tuteursActifs: 0,
    elevesActifs: 0,
    sessionsTotal: 0,
    revenusMois: 0,
    croissanceUtilisateurs: 0,
    tauxSatisfaction: 0
  });

  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  const [donneesGraphiques, setDonneesGraphiques] = useState({
    inscriptionsParMois: [] as any[],
    repartitionMatieres: [] as any[],
    revenusParMois: [] as any[]
  });

  const [utilisateursRecents, setUtilisateursRecents] = useState<any[]>([]);

  useEffect(() => {
    chargerDonnees();
  }, []);

  const chargerDonnees = async () => {
    try {
      setChargement(true);
      setErreur(null);

      // Charger les statistiques du dashboard
      const responseDashboard = await adminAPI.dashboard();
      if (responseDashboard.success && responseDashboard.stats) {
        const stats = responseDashboard.stats;
        setStatistiques({
          utilisateursTotal: stats.utilisateurs?.total || 0,
          tuteursActifs: stats.utilisateurs?.tuteurs || 0,
          elevesActifs: stats.utilisateurs?.eleves || 0,
          sessionsTotal: stats.sessions?.total || 0,
          revenusMois: stats.sessions?.revenus_mois || 0,
          croissanceUtilisateurs: stats.utilisateurs?.nouveaux_mois || 0,
          tauxSatisfaction: 0 // À calculer depuis les évaluations
        });
      }

      // Charger les statistiques détaillées
      const responseStats = await adminAPI.statistics({ periode: 'mois' });
      if (responseStats.success && responseStats.stats) {
        const stats = responseStats.stats;
        
        // Préparer les données des graphiques
        if (stats.evolution_inscriptions) {
          // Grouper par mois les inscriptions
          const inscriptionsParMois = stats.evolution_inscriptions.reduce((acc: any, item: any) => {
            const mois = new Date(item.date).toLocaleDateString('fr-FR', { month: 'short' });
            if (!acc[mois]) {
              acc[mois] = { mois, tuteurs: 0, eleves: 0 };
            }
            // Note: Il faudrait séparer tuteurs et élèves, pour l'instant on met tout dans eleves
            acc[mois].eleves += item.total;
            return acc;
          }, {});
          setDonneesGraphiques(prev => ({
            ...prev,
            inscriptionsParMois: Object.values(inscriptionsParMois).slice(-6)
          }));
        }

        if (stats.evolution_revenus) {
          const revenusParMois = stats.evolution_revenus.map((item: any) => ({
            mois: new Date(item.date).toLocaleDateString('fr-FR', { month: 'short' }),
            revenus: parseFloat(item.total) || 0
          })).slice(-6);
          setDonneesGraphiques(prev => ({
            ...prev,
            revenusParMois
          }));
        }
      }

      // Charger les utilisateurs récents
      const responseUsers = await adminAPI.users({ limite: 5 });
      if (responseUsers.success && responseUsers.utilisateurs) {
        const users = responseUsers.utilisateurs.data || responseUsers.utilisateurs || [];
        setUtilisateursRecents(users.slice(0, 4).map((user: any) => ({
          id: user.id,
          nom: `${user.prenom} ${user.nom}`,
          role: user.role,
          statut: user.actif ? 'actif' : 'suspendu',
          dateInscription: user.created_at
        })));
      }

    } catch (error: any) {
      console.error('Erreur lors du chargement des données:', error);
      setErreur(error.message || 'Erreur lors du chargement des données');
    } finally {
      setChargement(false);
    }
  };

  const CarteStatistique = ({ titre, valeur, icone: Icone, couleur, changement, unite = '' }: any) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{titre}</p>
          <p className={`text-2xl font-bold ${couleur}`}>
            {typeof valeur === 'number' && valeur > 1000
              ? `${(valeur / 1000).toFixed(0)}k`
              : valeur}{unite}
          </p>
          {changement && (
            <p className={`text-xs mt-1 ${changement > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {changement > 0 ? '+' : ''}{changement}% ce mois
            </p>
          )}
        </div>
        <div className={`p-3 rounded-full ${couleur === 'text-blue-600' ? 'bg-blue-50' :
          couleur === 'text-green-600' ? 'bg-green-50' :
            couleur === 'text-orange-600' ? 'bg-orange-50' : 'bg-purple-50'
          }`}>
          <Icone size={24} className={couleur} />
        </div>
      </div>
    </div>
  );

  const obtenirCouleurStatut = (statut: string) => {
    switch (statut) {
      case 'actif': return 'bg-green-100 text-green-800';
      case 'en_attente': return 'bg-yellow-100 text-yellow-800';
      case 'suspendu': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Fonction utilitaire pour afficher un rôle lisible
  const afficherRole = (role: string) => {
    switch (role) {
      case 'admin': return 'Administrateur';
      case 'tuteur': return 'Tuteur';
      case 'eleve': return 'Élève';
      default: return role;
    }
  };

  if (chargement) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center space-x-3">
          <Loader2 className="animate-spin h-8 w-8 text-blue-600" />
          <span className="text-gray-600 font-medium">Chargement des statistiques...</span>
        </div>
      </div>
    );
  }

  if (erreur) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <p className="text-red-800 font-medium">Erreur: {erreur}</p>
        <button
          onClick={chargerDonnees}
          className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-100 rounded-xl p-4 sm:p-6 border border-indigo-200">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
          Tableau de Bord Administrateur 👨‍💼
        </h1>
        <p className="text-sm sm:text-base text-gray-600">
          Vue d'ensemble de la plateforme Kay diague.sn
        </p>
      </div>

      {/* Statistiques principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <CarteStatistique
          titre="Utilisateurs Total"
          valeur={statistiques.utilisateursTotal}
          icone={Users}
          couleur="text-blue-600"
          changement={statistiques.croissanceUtilisateurs}
        />
        <CarteStatistique
          titre="Tuteurs Actifs"
          valeur={statistiques.tuteursActifs}
          icone={BookOpen}
          couleur="text-green-600"
        />
        <CarteStatistique
          titre="Élèves Inscrits"
          valeur={statistiques.elevesActifs}
          icone={Users}
          couleur="text-indigo-600"
        />
        <CarteStatistique
          titre="Sessions Total"
          valeur={statistiques.sessionsTotal}
          icone={TrendingUp}
          couleur="text-orange-600"
        />
      </div>

      {/* Statistiques financières */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <CarteStatistique
          titre="Revenus ce Mois"
          valeur={statistiques.revenusMois.toLocaleString('fr-FR')}
          icone={DollarSign}
          couleur="text-purple-600"
          unite=" CFA"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Graphique des inscriptions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Inscriptions par Mois
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={donneesGraphiques.inscriptionsParMois}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="mois" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="tuteurs" fill="#3B82F6" name="Tuteurs" />
              <Bar dataKey="eleves" fill="#10B981" name="Élèves" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Répartition des matières */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Répartition des Matières
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={donneesGraphiques.repartitionMatieres}
                cx="50%"
                cy="50%"
                outerRadius={100}
                fill="#8884d8"
                dataKey="valeur"
                label={({ nom, valeur }: any) => `${nom}: ${valeur}%`}
              >
                {donneesGraphiques.repartitionMatieres.map((entry: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={entry.couleur} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Graphique des revenus */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Évolution des Revenus
        </h3>
          <ResponsiveContainer width="100%" height={300}>
            {donneesGraphiques.revenusParMois.length > 0 ? (
              <LineChart data={donneesGraphiques.revenusParMois}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="mois" />
                <YAxis />
                <Tooltip formatter={(value: any) => [`${value.toLocaleString()} CFA`, 'Revenus']} />
                <Line
                  type="monotone"
                  dataKey="revenus"
                  stroke="#8B5CF6"
                  strokeWidth={3}
                  dot={{ fill: '#8B5CF6', strokeWidth: 2, r: 6 }}
                />
              </LineChart>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                Aucune donnée disponible
              </div>
            )}
          </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Utilisateurs récents */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Utilisateurs Récents
            </h3>
            <button
              onClick={() => naviguerVers('eleves')}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium active:scale-98 transition-all duration-200"
            >
              Voir Tous
            </button>
          </div>

          <div className="space-y-3">
            {utilisateursRecents.map((utilisateur: any) => (
              <div key={utilisateur.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="h-10 w-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-semibold">
                      {utilisateur.nom.split(' ').map((n: string) => n[0]).join('')}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{utilisateur.nom}</p>
                    <p className="text-sm text-gray-600 capitalize">{afficherRole(utilisateur.role)}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${obtenirCouleurStatut(utilisateur.statut)}`}>
                    {utilisateur.statut}
                  </span>
                  <button
                    onClick={() => naviguerVers('eleves')}
                    className="p-1 text-gray-400 hover:text-gray-600 active:scale-95 transition-all duration-200"
                    title="Voir le profil"
                  >
                    <Eye size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions rapides */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Actions Rapides
          </h3>

          <div className="space-y-3">
            <button
              onClick={() => naviguerVers('eleves')}
              className="w-full flex items-center space-x-3 p-4 border border-gray-300 rounded-lg hover:bg-green-50 hover:border-green-300 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md group"
            >
              <CheckCircle className="text-green-600 group-hover:text-green-700" size={20} />
              <div className="text-left">
                <p className="font-medium text-gray-900 group-hover:text-green-700">Valider les Tuteurs</p>
                <p className="text-sm text-gray-600">3 demandes en attente</p>
              </div>
            </button>

            <button
              onClick={() => naviguerVers('messages')}
              className="w-full flex items-center space-x-3 p-4 border border-gray-300 rounded-lg hover:bg-orange-50 hover:border-orange-300 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md group"
            >
              <AlertTriangle className="text-orange-600 group-hover:text-orange-700" size={20} />
              <div className="text-left">
                <p className="font-medium text-gray-900 group-hover:text-orange-700">Signalements</p>
                <p className="text-sm text-gray-600">2 signalements à traiter</p>
              </div>
            </button>

            <button
              onClick={() => naviguerVers('revenus')}
              className="w-full flex items-center space-x-3 p-4 border border-gray-300 rounded-lg hover:bg-blue-50 hover:border-blue-300 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md group"
            >
              <DollarSign className="text-blue-600 group-hover:text-blue-700" size={20} />
              <div className="text-left">
                <p className="font-medium text-gray-900 group-hover:text-blue-700">Paiements</p>
                <p className="text-sm text-gray-600">Gérer les transactions</p>
              </div>
            </button>

            <button
              onClick={() => naviguerVers('eleves')}
              className="w-full flex items-center space-x-3 p-4 border border-gray-300 rounded-lg hover:bg-red-50 hover:border-red-300 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md group"
            >
              <XCircle className="text-red-600 group-hover:text-red-700" size={20} />
              <div className="text-left">
                <p className="font-medium text-gray-900 group-hover:text-red-700">Suspensions</p>
                <p className="text-sm text-gray-600">Modérer les comptes</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TableauBordAdmin;