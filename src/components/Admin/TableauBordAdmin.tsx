import React, { useState } from 'react';
import { Users, BookOpen, DollarSign, TrendingUp, AlertTriangle, CheckCircle, XCircle, Eye } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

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

  const [statistiques] = useState({
    utilisateursTotal: 1247,
    tuteursActifs: 89,
    elevesActifs: 1158,
    sessionsTotal: 3456,
    revenusMois: 2450000,
    croissanceUtilisateurs: 12.5,
    tauxSatisfaction: 4.7
  });

  const [donneesGraphiques] = useState({
    inscriptionsParMois: [
      { mois: 'Jan', tuteurs: 12, eleves: 45 },
      { mois: 'Fév', tuteurs: 18, eleves: 67 },
      { mois: 'Mar', tuteurs: 15, eleves: 89 },
      { mois: 'Avr', tuteurs: 22, eleves: 123 },
      { mois: 'Mai', tuteurs: 28, eleves: 156 },
      { mois: 'Juin', tuteurs: 35, eleves: 189 }
    ],
    repartitionMatieres: [
      { nom: 'Mathématiques', valeur: 35, couleur: '#3B82F6' },
      { nom: 'Physique', valeur: 25, couleur: '#8B5CF6' },
      { nom: 'Français', valeur: 20, couleur: '#DC2626' },
      { nom: 'Anglais', valeur: 12, couleur: '#7C3AED' },
      { nom: 'Autres', valeur: 8, couleur: '#6B7280' }
    ],
    revenusParMois: [
      { mois: 'Jan', revenus: 1200000 },
      { mois: 'Fév', revenus: 1450000 },
      { mois: 'Mar', revenus: 1680000 },
      { mois: 'Avr', revenus: 1920000 },
      { mois: 'Mai', revenus: 2150000 },
      { mois: 'Juin', revenus: 2450000 }
    ]
  });

  const [utilisateursRecents] = useState([
    { id: 1, nom: 'Aminata Diop', role: 'tuteur', statut: 'actif', dateInscription: '2024-01-15' },
    { id: 2, nom: 'Moussa Kane', role: 'eleve', statut: 'actif', dateInscription: '2024-01-14' },
    { id: 3, nom: 'Fatou Sall', role: 'tuteur', statut: 'en_attente', dateInscription: '2024-01-13' },
    { id: 4, nom: 'Omar Ndiaye', role: 'eleve', statut: 'actif', dateInscription: '2024-01-12' }
  ]);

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

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-100 rounded-xl p-6 border border-indigo-200">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Tableau de Bord Administrateur 👨‍💼
        </h1>
        <p className="text-gray-600">
          Vue d'ensemble de la plateforme Kay diague.sn
        </p>
      </div>

      {/* Statistiques principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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
          changement={8.3}
        />
        <CarteStatistique
          titre="Sessions Total"
          valeur={statistiques.sessionsTotal}
          icone={TrendingUp}
          couleur="text-orange-600"
          changement={15.7}
        />
        <CarteStatistique
          titre="Revenus ce Mois"
          valeur={statistiques.revenusMois}
          icone={DollarSign}
          couleur="text-purple-600"
          changement={22.1}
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