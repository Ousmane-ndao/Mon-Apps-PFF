import React, { useState, useEffect } from 'react';
import { 
  BookOpen, Plus, Edit, Trash2, Video, FileText, Play, 
  Download, Loader2, X, ChevronUp, ChevronDown, Save,
  AlertCircle, CheckCircle
} from 'lucide-react';
import { coursAPI, leconsAPI } from '../../lib/api';

interface Lecon {
  id: number;
  cours_id: number;
  titre: string;
  description?: string;
  contenu?: string;
  ordre: number;
  duree_minutes?: number;
  type: 'video' | 'document' | 'texte' | 'exercice' | 'quiz';
  url_video?: string;
  fichier_url?: string;
  fichier_nom?: string;
  fichier_type?: string;
  fichier_taille?: number;
  est_gratuit: boolean;
  est_actif: boolean;
  created_at: string;
  updated_at: string;
}

interface GestionLeconsProps {
  coursId: number | string;
  onClose: () => void;
}

const GestionLecons: React.FC<GestionLeconsProps> = ({ coursId, onClose }) => {
  const [lecons, setLecons] = useState<Lecon[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [messageSucces, setMessageSucces] = useState<string | null>(null);
  const [modalNouvelleLecon, setModalNouvelleLecon] = useState(false);
  const [leconSelectionnee, setLeconSelectionnee] = useState<Lecon | null>(null);
  const [modificationEnCours, setModificationEnCours] = useState(false);

  const [nouvelleLecon, setNouvelleLecon] = useState({
    titre: '',
    description: '',
    contenu: '',
    type: 'texte' as 'video' | 'document' | 'texte' | 'exercice' | 'quiz',
    url_video: '',
    duree_minutes: 0,
    est_gratuit: false,
    est_actif: true,
    fichier: null as File | null,
  });

  useEffect(() => {
    chargerLecons();
  }, [coursId]);

  const chargerLecons = async () => {
    try {
      setChargement(true);
      setErreur(null);
      const response = await coursAPI.lecons(coursId);
      if (response.success && response.lecons) {
        setLecons(response.lecons);
      }
    } catch (error: any) {
      console.error('Erreur chargement leçons:', error);
      setErreur(error?.message || 'Erreur lors du chargement des leçons');
    } finally {
      setChargement(false);
    }
  };

  const gererCreationLecon = async () => {
    if (!nouvelleLecon.titre.trim()) {
      setErreur('Le titre est obligatoire');
      return;
    }

    if (nouvelleLecon.type === 'video' && !nouvelleLecon.url_video.trim()) {
      setErreur('L\'URL de la vidéo est obligatoire pour les leçons de type vidéo');
      return;
    }

    try {
      setModificationEnCours(true);
      setErreur(null);

      const formData = new FormData();
      formData.append('cours_id', coursId.toString()); // Ajouter cours_id pour la validation
      formData.append('titre', nouvelleLecon.titre);
      formData.append('description', nouvelleLecon.description || '');
      formData.append('contenu', nouvelleLecon.contenu || '');
      formData.append('type', nouvelleLecon.type);
      formData.append('duree_minutes', nouvelleLecon.duree_minutes.toString());
      formData.append('est_gratuit', nouvelleLecon.est_gratuit ? '1' : '0');
      formData.append('est_actif', nouvelleLecon.est_actif ? '1' : '0');
      
      if (nouvelleLecon.url_video) {
        formData.append('url_video', nouvelleLecon.url_video);
      }

      if (nouvelleLecon.fichier) {
        formData.append('fichier', nouvelleLecon.fichier);
      }

      const response = await coursAPI.createLecon(coursId, formData);

      if (response.success) {
        setMessageSucces('Leçon créée avec succès');
        setModalNouvelleLecon(false);
        setNouvelleLecon({
          titre: '',
          description: '',
          contenu: '',
          type: 'texte',
          url_video: '',
          duree_minutes: 0,
          est_gratuit: false,
          est_actif: true,
          fichier: null,
        });
        await chargerLecons();
        setTimeout(() => setMessageSucces(null), 3000);
      }
    } catch (error: any) {
      console.error('Erreur création leçon:', error);
      const messageErreur = error?.response?.data?.message 
        || error?.response?.data?.error
        || error?.message 
        || 'Erreur lors de la création de la leçon';
      setErreur(messageErreur);
    } finally {
      setModificationEnCours(false);
    }
  };

  const gererModificationLecon = async () => {
    if (!leconSelectionnee) return;
    if (!nouvelleLecon.titre.trim()) {
      setErreur('Le titre est obligatoire');
      return;
    }

    try {
      setModificationEnCours(true);
      setErreur(null);

      const formData = new FormData();
      formData.append('titre', nouvelleLecon.titre);
      formData.append('description', nouvelleLecon.description || '');
      formData.append('contenu', nouvelleLecon.contenu || '');
      formData.append('type', nouvelleLecon.type);
      formData.append('duree_minutes', nouvelleLecon.duree_minutes.toString());
      formData.append('est_gratuit', nouvelleLecon.est_gratuit ? '1' : '0');
      formData.append('est_actif', nouvelleLecon.est_actif ? '1' : '0');
      
      if (nouvelleLecon.url_video) {
        formData.append('url_video', nouvelleLecon.url_video);
      }

      if (nouvelleLecon.fichier) {
        formData.append('fichier', nouvelleLecon.fichier);
      }

      const response = await leconsAPI.update(leconSelectionnee.id, formData);

      if (response.success) {
        setMessageSucces('Leçon mise à jour avec succès');
        setModalNouvelleLecon(false);
        setLeconSelectionnee(null);
        setNouvelleLecon({
          titre: '',
          description: '',
          contenu: '',
          type: 'texte',
          url_video: '',
          duree_minutes: 0,
          est_gratuit: false,
          est_actif: true,
          fichier: null,
        });
        await chargerLecons();
        setTimeout(() => setMessageSucces(null), 3000);
      }
    } catch (error: any) {
      console.error('Erreur modification leçon:', error);
      const messageErreur = error?.response?.data?.message 
        || error?.response?.data?.error
        || error?.message 
        || 'Erreur lors de la modification de la leçon';
      setErreur(messageErreur);
    } finally {
      setModificationEnCours(false);
    }
  };

  const gererSuppressionLecon = async (leconId: number) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette leçon ?')) {
      return;
    }

    try {
      setErreur(null);
      const response = await leconsAPI.delete(leconId);
      if (response.success) {
        setMessageSucces('Leçon supprimée avec succès');
        await chargerLecons();
        setTimeout(() => setMessageSucces(null), 3000);
      }
    } catch (error: any) {
      console.error('Erreur suppression leçon:', error);
      setErreur(error?.message || 'Erreur lors de la suppression');
    }
  };

  const ouvrirModalModification = (lecon: Lecon) => {
    setLeconSelectionnee(lecon);
    setNouvelleLecon({
      titre: lecon.titre,
      description: lecon.description || '',
      contenu: lecon.contenu || '',
      type: lecon.type,
      url_video: lecon.url_video || '',
      duree_minutes: lecon.duree_minutes || 0,
      est_gratuit: lecon.est_gratuit,
      est_actif: lecon.est_actif,
      fichier: null,
    });
    setModalNouvelleLecon(true);
  };

  const changerOrdre = async (leconId: number, direction: 'up' | 'down') => {
    const index = lecons.findIndex(l => l.id === leconId);
    if (index === -1) return;

    const nouvelleOrdre = [...lecons];
    if (direction === 'up' && index > 0) {
      [nouvelleOrdre[index], nouvelleOrdre[index - 1]] = [nouvelleOrdre[index - 1], nouvelleOrdre[index]];
    } else if (direction === 'down' && index < nouvelleOrdre.length - 1) {
      [nouvelleOrdre[index], nouvelleOrdre[index + 1]] = [nouvelleOrdre[index + 1], nouvelleOrdre[index]];
    } else {
      return;
    }

    // Mettre à jour les ordres
    const leconsAvecOrdre = nouvelleOrdre.map((lecon, idx) => ({
      id: lecon.id,
      ordre: idx
    }));

    try {
      await leconsAPI.reorder(leconsAvecOrdre);
      await chargerLecons();
    } catch (error: any) {
      console.error('Erreur réorganisation:', error);
      setErreur('Erreur lors de la réorganisation des leçons');
    }
  };

  const obtenirIconeType = (type: string) => {
    switch (type) {
      case 'video': return Video;
      case 'document': return FileText;
      case 'exercice': return BookOpen;
      case 'quiz': return BookOpen;
      default: return FileText;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* En-tête */}
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Gestion des Leçons</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={24} />
          </button>
        </div>

        {/* Messages */}
        {messageSucces && (
          <div className="mx-6 mt-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center space-x-2">
            <CheckCircle className="h-5 w-5" />
            <span>{messageSucces}</span>
          </div>
        )}

        {erreur && (
          <div className="mx-6 mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center space-x-2">
            <AlertCircle className="h-5 w-5" />
            <span>{erreur}</span>
          </div>
        )}

        {/* Contenu */}
        <div className="flex-1 overflow-y-auto p-6">
          {chargement ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="animate-spin text-blue-600" size={32} />
              <span className="ml-3 text-gray-600">Chargement des leçons...</span>
            </div>
          ) : lecons.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="mx-auto mb-4 text-gray-400" size={48} />
              <p className="text-gray-600">Aucune leçon pour ce cours</p>
              <button
                onClick={() => setModalNouvelleLecon(true)}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Ajouter une leçon
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-end mb-4">
                <button
                  onClick={() => {
                    setLeconSelectionnee(null);
                    setNouvelleLecon({
                      titre: '',
                      description: '',
                      contenu: '',
                      type: 'texte',
                      url_video: '',
                      duree_minutes: 0,
                      est_gratuit: false,
                      est_actif: true,
                      fichier: null,
                    });
                    setModalNouvelleLecon(true);
                  }}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Plus size={20} />
                  <span>Nouvelle Leçon</span>
                </button>
              </div>

              {lecons.map((lecon, index) => {
                const IconeType = obtenirIconeType(lecon.type);
                return (
                  <div
                    key={lecon.id}
                    className={`border rounded-lg p-4 ${lecon.est_actif ? 'bg-white' : 'bg-gray-50'}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => changerOrdre(lecon.id, 'up')}
                              disabled={index === 0}
                              className="p-1 disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ChevronUp size={16} />
                            </button>
                            <button
                              onClick={() => changerOrdre(lecon.id, 'down')}
                              disabled={index === lecons.length - 1}
                              className="p-1 disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ChevronDown size={16} />
                            </button>
                          </div>
                          <IconeType className="text-blue-600" size={20} />
                          <div>
                            <h3 className="font-semibold text-gray-900">{lecon.titre}</h3>
                            <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                              <span className="capitalize">{lecon.type}</span>
                              {lecon.duree_minutes && (
                                <span>{lecon.duree_minutes} min</span>
                              )}
                              {lecon.est_gratuit && (
                                <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs">Gratuit</span>
                              )}
                              {!lecon.est_actif && (
                                <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs">Inactif</span>
                              )}
                            </div>
                          </div>
                        </div>
                        {lecon.description && (
                          <p className="mt-2 text-sm text-gray-600 line-clamp-2">{lecon.description}</p>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        <button
                          onClick={() => ouvrirModalModification(lecon)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                          title="Modifier"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => gererSuppressionLecon(lecon.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          title="Supprimer"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal création/édition leçon */}
        {modalNouvelleLecon && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">
                {leconSelectionnee ? 'Modifier la Leçon' : 'Nouvelle Leçon'}
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Titre *
                  </label>
                  <input
                    type="text"
                    value={nouvelleLecon.titre}
                    onChange={(e) => setNouvelleLecon({ ...nouvelleLecon, titre: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Ex: Introduction à l'algèbre"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type de leçon *
                  </label>
                  <select
                    value={nouvelleLecon.type}
                    onChange={(e) => setNouvelleLecon({ ...nouvelleLecon, type: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="texte">Texte</option>
                    <option value="video">Vidéo</option>
                    <option value="document">Document</option>
                    <option value="exercice">Exercice</option>
                    <option value="quiz">Quiz</option>
                  </select>
                </div>

                {nouvelleLecon.type === 'video' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      URL de la vidéo (YouTube, Vimeo, etc.) *
                    </label>
                    <input
                      type="url"
                      value={nouvelleLecon.url_video}
                      onChange={(e) => setNouvelleLecon({ ...nouvelleLecon, url_video: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="https://www.youtube.com/watch?v=..."
                    />
                  </div>
                )}

                {nouvelleLecon.type === 'document' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Fichier (PDF, DOC, PPT, ZIP - max 50 Mo)
                    </label>
                    <input
                      type="file"
                      onChange={(e) => setNouvelleLecon({ ...nouvelleLecon, fichier: e.target.files?.[0] || null })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.rar"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={nouvelleLecon.description}
                    onChange={(e) => setNouvelleLecon({ ...nouvelleLecon, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    placeholder="Description courte de la leçon"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contenu (texte riche)
                  </label>
                  <textarea
                    value={nouvelleLecon.contenu}
                    onChange={(e) => setNouvelleLecon({ ...nouvelleLecon, contenu: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    rows={6}
                    placeholder="Contenu détaillé de la leçon (peut contenir du HTML)"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Durée (minutes)
                    </label>
                    <input
                      type="number"
                      value={nouvelleLecon.duree_minutes}
                      onChange={(e) => setNouvelleLecon({ ...nouvelleLecon, duree_minutes: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      min="0"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={nouvelleLecon.est_gratuit}
                      onChange={(e) => setNouvelleLecon({ ...nouvelleLecon, est_gratuit: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm text-gray-700">Leçon gratuite</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={nouvelleLecon.est_actif}
                      onChange={(e) => setNouvelleLecon({ ...nouvelleLecon, est_actif: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm text-gray-700">Active</span>
                  </label>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    onClick={() => {
                      setModalNouvelleLecon(false);
                      setLeconSelectionnee(null);
                      setErreur(null);
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={leconSelectionnee ? gererModificationLecon : gererCreationLecon}
                    disabled={modificationEnCours}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center space-x-2"
                  >
                    {modificationEnCours ? (
                      <Loader2 className="animate-spin" size={18} />
                    ) : (
                      <Save size={18} />
                    )}
                    <span>{leconSelectionnee ? 'Enregistrer' : 'Créer'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GestionLecons;

