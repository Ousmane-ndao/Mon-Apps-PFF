import React, { useState, useEffect } from 'react';
import { GraduationCap, Plus, Edit, Trash2, BookOpen, Users, Loader2, AlertCircle, X } from 'lucide-react';
import { niveauxScolairesAPI } from '../../lib/api';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';

interface NiveauScolaire {
  id: number;
  nom: string;
  cycle: 'Collège' | 'Lycée';
  ordre: number;
  description?: string;
  actif?: boolean;
  nombre_cours?: number;
  nombre_eleves?: number;
}

interface Statistiques {
  college: {
    nombre_niveaux: number;
    nombre_cours: number;
  };
  lycee: {
    nombre_niveaux: number;
    nombre_cours: number;
  };
}

const GestionNiveaux: React.FC = () => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [niveaux, setNiveaux] = useState<NiveauScolaire[]>([]);
  const [statistiques, setStatistiques] = useState<Statistiques | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [modalNouveauNiveau, setModalNouveauNiveau] = useState(false);
  const [niveauSelectionne, setNiveauSelectionne] = useState<NiveauScolaire | null>(null);
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const [messageSucces, setMessageSucces] = useState<string | null>(null);

  // Formulaire
  const [formData, setFormData] = useState({
    nom: '',
    cycle: '' as 'Collège' | 'Lycée' | '',
    ordre: '',
    description: '',
    actif: true,
  });

  useEffect(() => {
    chargerDonnees();
  }, []);

  const chargerDonnees = async () => {
    try {
      setChargement(true);
      setErreur(null);

      const [responseNiveaux, responseStatistiques] = await Promise.all([
        niveauxScolairesAPI.list({ actif: true }),
        niveauxScolairesAPI.statistiques(),
      ]);

      if (responseNiveaux.success && responseNiveaux.niveaux) {
        setNiveaux(responseNiveaux.niveaux);
      }

      if (responseStatistiques.success && responseStatistiques.statistiques) {
        setStatistiques(responseStatistiques.statistiques);
      }
    } catch (error: any) {
      console.error('Erreur lors du chargement des niveaux:', error);
      setErreur(error.message || 'Erreur lors du chargement des données');
    } finally {
      setChargement(false);
    }
  };

  const ouvrirModalNouveau = () => {
    setNiveauSelectionne(null);
    setFormData({
      nom: '',
      cycle: '',
      ordre: '',
      description: '',
      actif: true,
    });
    setModalNouveauNiveau(true);
  };

  const ouvrirModalModification = (niveau: NiveauScolaire) => {
    setNiveauSelectionne(niveau);
    setFormData({
      nom: niveau.nom,
      cycle: niveau.cycle,
      ordre: niveau.ordre.toString(),
      description: niveau.description || '',
      actif: niveau.actif ?? true,
    });
    setModalNouveauNiveau(true);
  };

  const gererSoumission = async () => {
    if (!formData.nom || !formData.cycle || !formData.ordre) {
      setErreur('Veuillez remplir tous les champs obligatoires');
      return;
    }

    try {
      setEnvoiEnCours(true);
      setErreur(null);

      const donnees = {
        nom: formData.nom,
        cycle: formData.cycle,
        ordre: parseInt(formData.ordre),
        description: formData.description || null,
        actif: formData.actif,
      };

      if (niveauSelectionne) {
        // Modification
        const response = await niveauxScolairesAPI.update(niveauSelectionne.id, donnees);
        if (response.success) {
          setMessageSucces('Niveau modifié avec succès');
          setModalNouveauNiveau(false);
          await chargerDonnees();
        } else {
          setErreur(response.message || 'Erreur lors de la modification');
        }
      } else {
        // Création
        const response = await niveauxScolairesAPI.create(donnees);
        if (response.success) {
          setMessageSucces('Niveau créé avec succès');
          setModalNouveauNiveau(false);
          await chargerDonnees();
        } else {
          setErreur(response.message || 'Erreur lors de la création');
        }
      }
    } catch (error: any) {
      console.error('Erreur:', error);
      setErreur(error.message || 'Une erreur est survenue');
    } finally {
      setEnvoiEnCours(false);
    }
  };

  const gererSuppression = async (niveau: NiveauScolaire) => {
    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer le niveau "${niveau.nom}" ?`)) {
      return;
    }

    try {
      setErreur(null);
      const response = await niveauxScolairesAPI.delete(niveau.id);
      
      if (response.success) {
        setMessageSucces('Niveau supprimé avec succès');
        await chargerDonnees();
      } else {
        setErreur(response.message || 'Erreur lors de la suppression');
      }
    } catch (error: any) {
      console.error('Erreur:', error);
      setErreur(error.message || 'Une erreur est survenue');
    }
  };

  const obtenirCouleurCycle = (cycle: string) => {
    return cycle === 'Collège' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800';
  };

  // Vérifier si l'utilisateur est admin
  const estAdmin = utilisateurConnecte?.role === 'admin';

  if (chargement) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Messages de succès/erreur */}
      {messageSucces && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg flex items-center justify-between">
          <span>{messageSucces}</span>
          <button
            onClick={() => setMessageSucces(null)}
            className="text-green-600 hover:text-green-800"
          >
            <X size={20} />
          </button>
        </div>
      )}

      {erreur && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle size={20} />
            <span>{erreur}</span>
          </div>
          <button
            onClick={() => setErreur(null)}
            className="text-red-600 hover:text-red-800"
          >
            <X size={20} />
          </button>
        </div>
      )}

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
          
          {estAdmin && (
            <button
              onClick={ouvrirModalNouveau}
              className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <Plus size={20} />
              <span>Nouveau Niveau</span>
            </button>
          )}
        </div>
      </div>

      {/* Statistiques par cycle */}
      {statistiques && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Collège</h3>
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                {statistiques.college.nombre_niveaux} niveaux
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <p className="text-2xl font-bold text-blue-600">{statistiques.college.nombre_cours}</p>
                <p className="text-sm text-blue-700">Cours</p>
              </div>
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <p className="text-2xl font-bold text-blue-600">-</p>
                <p className="text-sm text-blue-700">Élèves</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Lycée</h3>
              <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                {statistiques.lycee.nombre_niveaux} niveaux
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <p className="text-2xl font-bold text-green-600">{statistiques.lycee.nombre_cours}</p>
                <p className="text-sm text-green-700">Cours</p>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <p className="text-2xl font-bold text-green-600">-</p>
                <p className="text-sm text-green-700">Élèves</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Liste des niveaux */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            Tous les Niveaux ({niveaux.length})
          </h3>
        </div>
        
        {niveaux.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <GraduationCap className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <p>Aucun niveau scolaire trouvé</p>
          </div>
        ) : (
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
                        {niveau.actif === false && (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                            Inactif
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-6 text-sm text-gray-600">
                        <div className="flex items-center space-x-1">
                          <BookOpen size={16} />
                          <span>{niveau.nombre_cours || 0} cours</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Users size={16} />
                          <span>{niveau.nombre_eleves || 0} élèves</span>
                        </div>
                      </div>
                      {niveau.description && (
                        <p className="text-sm text-gray-500 mt-1">{niveau.description}</p>
                      )}
                    </div>
                  </div>
                  
                  {estAdmin && (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => ouvrirModalModification(niveau)}
                        className="p-2 text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors active:scale-95"
                        title="Modifier"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => gererSuppression(niveau)}
                        className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors active:scale-95"
                        title="Supprimer"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal nouveau/modifier niveau */}
      {modalNouveauNiveau && estAdmin && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {niveauSelectionne ? 'Modifier le Niveau' : 'Ajouter un Nouveau Niveau'}
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom du niveau *
                </label>
                <input
                  type="text"
                  value={formData.nom}
                  onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Ex: 6ème"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cycle *
                </label>
                <select
                  value={formData.cycle}
                  onChange={(e) => setFormData({ ...formData, cycle: e.target.value as 'Collège' | 'Lycée' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">Sélectionner un cycle</option>
                  <option value="Collège">Collège</option>
                  <option value="Lycée">Lycée</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ordre *
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.ordre}
                  onChange={(e) => setFormData({ ...formData, ordre: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="1"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Description du niveau (optionnel)"
                  rows={3}
                />
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="actif"
                  checked={formData.actif}
                  onChange={(e) => setFormData({ ...formData, actif: e.target.checked })}
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                />
                <label htmlFor="actif" className="ml-2 block text-sm text-gray-700">
                  Actif
                </label>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setModalNouveauNiveau(false);
                  setNiveauSelectionne(null);
                  setErreur(null);
                }}
                disabled={envoiEnCours}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={gererSoumission}
                disabled={envoiEnCours}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50 flex items-center space-x-2"
              >
                {envoiEnCours && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{niveauSelectionne ? 'Modifier' : 'Ajouter'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionNiveaux;
