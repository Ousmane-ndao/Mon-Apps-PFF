import React, { useState } from 'react';
import { GraduationCap, Plus, Edit, Trash2, BookOpen, Users } from 'lucide-react';

interface NiveauScolaire {
  id: string;
  nom: string;
  cycle: 'Collège' | 'Lycée';
  ordre: number;
  nombreCours: number;
  nombreEleves: number;
}

const GestionNiveaux: React.FC = () => {
  const [niveaux] = useState<NiveauScolaire[]>([
    { id: '1', nom: '6ème', cycle: 'Collège', ordre: 1, nombreCours: 45, nombreEleves: 120 },
    { id: '2', nom: '5ème', cycle: 'Collège', ordre: 2, nombreCours: 38, nombreEleves: 95 },
    { id: '3', nom: '4ème', cycle: 'Collège', ordre: 3, nombreCours: 42, nombreEleves: 110 },
    { id: '4', nom: '3ème', cycle: 'Collège', ordre: 4, nombreCours: 55, nombreEleves: 140 },
    { id: '5', nom: '2nde', cycle: 'Lycée', ordre: 5, nombreCours: 48, nombreEleves: 85 },
    { id: '6', nom: '1ère', cycle: 'Lycée', ordre: 6, nombreCours: 52, nombreEleves: 75 },
    { id: '7', nom: 'Terminale', cycle: 'Lycée', ordre: 7, nombreCours: 60, nombreEleves: 90 }
  ]);

  const [modalNouveauNiveau, setModalNouveauNiveau] = useState(false);
  const [niveauSelectionne, setNiveauSelectionne] = useState<NiveauScolaire | null>(null);

  const obtenirCouleurCycle = (cycle: string) => {
    return cycle === 'Collège' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800';
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center">
              <GraduationCap className="mr-3 text-indigo-600" size={28} />
              Gestion des Niveaux Scolaires
            </h2>
            <p className="text-gray-600 mt-1">
              Organisez les cours par niveau de la 6ème à la Terminale
            </p>
          </div>
          
          <button
            onClick={() => {
              setNiveauSelectionne(null);
              setModalNouveauNiveau(true);
            }}
            className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            <Plus size={20} />
            <span>Nouveau Niveau</span>
          </button>
        </div>
      </div>

      {/* Statistiques par cycle */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Collège</h3>
            <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
              4 niveaux
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <p className="text-2xl font-bold text-blue-600">180</p>
              <p className="text-sm text-blue-700">Cours</p>
            </div>
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <p className="text-2xl font-bold text-blue-600">465</p>
              <p className="text-sm text-blue-700">Élèves</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Lycée</h3>
            <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
              3 niveaux
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <p className="text-2xl font-bold text-green-600">160</p>
              <p className="text-sm text-green-700">Cours</p>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <p className="text-2xl font-bold text-green-600">250</p>
              <p className="text-sm text-green-700">Élèves</p>
            </div>
          </div>
        </div>
      </div>

      {/* Liste des niveaux */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            Tous les Niveaux ({niveaux.length})
          </h3>
        </div>
        
        <div className="divide-y divide-gray-200">
          {niveaux.map((niveau) => (
            <div key={niveau.id} className="p-6 hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center justify-center w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg">
                    <span className="text-white font-bold text-sm">{niveau.ordre}</span>
                  </div>
                  
                  <div>
                    <div className="flex items-center space-x-3 mb-1">
                      <h4 className="text-lg font-semibold text-gray-900">{niveau.nom}</h4>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${obtenirCouleurCycle(niveau.cycle)}`}>
                        {niveau.cycle}
                      </span>
                    </div>
                    
                    <div className="flex items-center space-x-6 text-sm text-gray-600">
                      <div className="flex items-center space-x-1">
                        <BookOpen size={16} />
                        <span>{niveau.nombreCours} cours</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Users size={16} />
                        <span>{niveau.nombreEleves} élèves</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      setNiveauSelectionne(niveau);
                      setModalNouveauNiveau(true);
                    }}
                    className="p-2 text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors active:scale-95"
                    title="Modifier"
                  >
                    <Edit size={18} />
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm(`Êtes-vous sûr de vouloir supprimer le niveau "${niveau.nom}" ?`)) {
                        // Fonctionnalité de suppression - à implémenter via API si nécessaire
                        // Note: Pour l'instant, les niveaux sont gérés via la base de données directement
                        alert('La suppression de niveaux scolaires doit être effectuée directement dans la base de données pour éviter les conflits avec les cours existants.');
                      }
                    }}
                    className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors active:scale-95"
                    title="Supprimer"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal nouveau niveau */}
      {modalNouveauNiveau && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {niveauSelectionne ? 'Modifier le Niveau' : 'Ajouter un Nouveau Niveau'}
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom du niveau
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Ex: 6ème"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cycle
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent">
                  <option value="">Sélectionner un cycle</option>
                  <option value="Collège">Collège</option>
                  <option value="Lycée">Lycée</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ordre
                </label>
                <input
                  type="number"
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="1"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setModalNouveauNiveau(false);
                  setNiveauSelectionne(null);
                }}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  // Fonctionnalité d'ajout/modification - à implémenter via API si nécessaire
                  // Note: Pour l'instant, les niveaux sont gérés via la base de données directement
                  alert('L\'ajout/modification de niveaux scolaires doit être effectué directement dans la base de données pour maintenir l\'intégrité des données.');
                  setModalNouveauNiveau(false);
                  setNiveauSelectionne(null);
                }}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
              >
                {niveauSelectionne ? 'Modifier' : 'Ajouter'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionNiveaux;