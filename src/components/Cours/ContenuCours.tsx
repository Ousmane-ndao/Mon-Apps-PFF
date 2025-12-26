import React, { useState, useEffect } from 'react';
import { 
  BookOpen, Video, FileText, Play, Download, Loader2, 
  ChevronRight, Lock, CheckCircle, AlertCircle, X
} from 'lucide-react';
import { coursAPI, leconsAPI } from '../../lib/api';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';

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
}

interface ContenuCoursProps {
  coursId: number | string;
  onClose?: () => void;
}

const ContenuCours: React.FC<ContenuCoursProps> = ({ coursId, onClose }) => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [lecons, setLecons] = useState<Lecon[]>([]);
  const [leconSelectionnee, setLeconSelectionnee] = useState<Lecon | null>(null);
  const [cours, setCours] = useState<any>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [accesLimite, setAccesLimite] = useState(false);

  useEffect(() => {
    chargerContenu();
  }, [coursId]);

  const chargerContenu = async () => {
    try {
      setChargement(true);
      setErreur(null);

      // Charger le cours
      const responseCours = await coursAPI.get(coursId);
      if (responseCours.success && responseCours.cours) {
        setCours(responseCours.cours);
      }

      // Charger les leçons
      const responseLecons = await coursAPI.lecons(coursId);
      if (responseLecons.success && responseLecons.lecons) {
        setLecons(responseLecons.lecons);
        // Sélectionner la première leçon par défaut
        if (responseLecons.lecons.length > 0) {
          setLeconSelectionnee(responseLecons.lecons[0]);
        }
        
        // Afficher un message si l'accès est limité (leçons gratuites uniquement)
        if (responseLecons.acces_limite && responseLecons.message) {
          setAccesLimite(true);
          console.info(responseLecons.message);
        } else {
          setAccesLimite(false);
        }
      }
    } catch (error: any) {
      console.error('Erreur chargement contenu:', error);
      const errorMessage = error?.response?.data?.message || error?.message || 'Erreur lors du chargement du contenu';
      setErreur(errorMessage);
      
      // Si l'erreur indique qu'une réservation est nécessaire, proposer une action
      if (errorMessage.includes('réserver') || errorMessage.includes('réservation')) {
        // L'erreur sera affichée avec un message informatif
      }
    } finally {
      setChargement(false);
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

  const telechargerFichier = (lecon: Lecon) => {
    if (lecon.fichier_url) {
      window.open(lecon.fichier_url, '_blank');
    }
  };

  const obtenirUrlVideo = (url: string) => {
    // Convertir les URLs YouTube en URLs d'embed
    if (url.includes('youtube.com/watch?v=')) {
      const videoId = url.split('v=')[1]?.split('&')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    } else if (url.includes('youtu.be/')) {
      const videoId = url.split('youtu.be/')[1]?.split('?')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    } else if (url.includes('vimeo.com/')) {
      const videoId = url.split('vimeo.com/')[1]?.split('?')[0];
      return `https://player.vimeo.com/video/${videoId}`;
    }
    return url;
  };

  if (chargement) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-blue-600" size={32} />
        <span className="ml-3 text-gray-600">Chargement du contenu...</span>
      </div>
    );
  }

  if (erreur) {
    return (
      <div className="p-6">
        <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg mb-4">
          <div className="flex items-start space-x-3">
            <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="font-medium mb-2">{erreur}</p>
              {erreur.includes('réserver') && (
                <div className="mt-3 space-y-2">
                  <p className="text-sm text-yellow-700 mb-3">
                    Pour accéder à ce cours, suivez ces étapes :
                  </p>
                  <div className="bg-white rounded-lg p-3 mb-3 space-y-2">
                    <div className="flex items-center space-x-2 text-sm">
                      <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-semibold">1</span>
                      <span>Trouvez un tuteur qui donne ce cours</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm">
                      <span className="w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center text-xs font-semibold">2</span>
                      <span>Réservez une session avec ce tuteur</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm">
                      <span className="w-6 h-6 bg-purple-600 text-white rounded-full flex items-center justify-center text-xs font-semibold">3</span>
                      <span>Payez pour confirmer votre réservation</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm">
                      <span className="w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xs font-semibold">4</span>
                      <span>Accédez au contenu complet du cours</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                        if (onClose) onClose();
                        // Stocker l'ID du cours pour le filtre dans la recherche de tuteurs
                        sessionStorage.setItem('coursIdRecherche', String(coursId));
                        window.dispatchEvent(new CustomEvent('navigation', { 
                          detail: { onglet: 'tuteurs' } 
                        }));
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                    >
                      Étape 1 : Trouver un tuteur
                    </button>
                    <button
                      onClick={() => {
                        if (onClose) onClose();
                        window.dispatchEvent(new CustomEvent('navigation', { 
                          detail: { onglet: 'reservations' } 
                        }));
                      }}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                    >
                      Étape 2 : Réserver
                    </button>
                  </div>
                </div>
              )}
            </div>
            {onClose && (
              <button
                onClick={onClose}
                className="text-yellow-600 hover:text-yellow-800"
              >
                <X size={20} />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      {/* En-tête */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{cours?.titre || 'Contenu du Cours'}</h2>
            {cours && (
              <p className="text-gray-600 mt-1">{cours.description}</p>
            )}
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>
          )}
        </div>
      </div>

      {/* Message d'information si accès limité */}
      {accesLimite && lecons.length > 0 && (
        <div className="p-4 bg-blue-50 border-b border-blue-200">
          <div className="flex items-start space-x-2">
            <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-blue-800 font-medium">
                Vous visualisez les leçons gratuites de ce cours.
              </p>
              <p className="text-xs text-blue-700 mt-1">
                Pour accéder à tout le contenu, vous devez : 1) Trouver un tuteur qui donne ce cours, 2) Réserver une session, 3) Payer pour confirmer.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  onClick={() => {
                    if (onClose) onClose();
                    // Stocker l'ID du cours pour le filtre dans la recherche de tuteurs
                    sessionStorage.setItem('coursIdRecherche', String(coursId));
                    window.dispatchEvent(new CustomEvent('navigation', { 
                      detail: { onglet: 'tuteurs' } 
                    }));
                  }}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-xs font-medium"
                >
                  Étape 1 : Trouver un tuteur
                </button>
                <button
                  onClick={() => {
                    if (onClose) onClose();
                    window.dispatchEvent(new CustomEvent('navigation', { 
                      detail: { onglet: 'reservations' } 
                    }));
                  }}
                  className="px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-xs font-medium"
                >
                  Étape 2 : Réserver
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
        {/* Liste des leçons (sidebar) */}
        <div className="w-full md:w-64 border-r border-gray-200 overflow-y-auto bg-gray-50">
          <div className="p-4">
            <h3 className="font-semibold text-gray-900 mb-4">Leçons ({lecons.length})</h3>
            <div className="space-y-2">
              {lecons.map((lecon, index) => {
                const IconeType = obtenirIconeType(lecon.type);
                const estSelectionnee = leconSelectionnee?.id === lecon.id;
                return (
                  <button
                    key={lecon.id}
                    onClick={() => setLeconSelectionnee(lecon)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      estSelectionnee
                        ? 'bg-blue-100 border-2 border-blue-500'
                        : 'bg-white border border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0 mt-1">
                        <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-semibold">
                          {index + 1}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <IconeType size={16} className="text-blue-600 flex-shrink-0" />
                          <h4 className="font-medium text-sm text-gray-900 truncate">{lecon.titre}</h4>
                        </div>
                        <div className="flex items-center space-x-2 mt-1">
                          {lecon.est_gratuit && (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Gratuit</span>
                          )}
                          {lecon.duree_minutes && (
                            <span className="text-xs text-gray-500">{lecon.duree_minutes} min</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Contenu de la leçon sélectionnée */}
        <div className="flex-1 overflow-y-auto p-6">
          {leconSelectionnee ? (
            <div className="max-w-4xl mx-auto">
              <div className="mb-6">
                <div className="flex items-center space-x-2 text-sm text-gray-600 mb-2">
                  <span className="capitalize">{leconSelectionnee.type}</span>
                  {leconSelectionnee.duree_minutes && (
                    <>
                      <span>•</span>
                      <span>{leconSelectionnee.duree_minutes} minutes</span>
                    </>
                  )}
                </div>
                <h1 className="text-3xl font-bold text-gray-900">{leconSelectionnee.titre}</h1>
                {leconSelectionnee.description && (
                  <p className="text-gray-600 mt-2">{leconSelectionnee.description}</p>
                )}
              </div>

              {/* Contenu vidéo */}
              {leconSelectionnee.type === 'video' && leconSelectionnee.url_video && (
                <div className="mb-6">
                  <div className="aspect-video bg-black rounded-lg overflow-hidden">
                    <iframe
                      src={obtenirUrlVideo(leconSelectionnee.url_video)}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}

              {/* Contenu texte */}
              {leconSelectionnee.contenu && (
                <div className="mb-6">
                  <div 
                    className="prose max-w-none"
                    dangerouslySetInnerHTML={{ __html: leconSelectionnee.contenu }}
                  />
                </div>
              )}

              {/* Fichier document */}
              {leconSelectionnee.type === 'document' && leconSelectionnee.fichier_url && (
                <div className="mb-6">
                  <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <FileText className="text-blue-600" size={32} />
                        <div>
                          <p className="font-medium text-gray-900">{leconSelectionnee.fichier_nom || 'Document'}</p>
                          {leconSelectionnee.fichier_taille && (
                            <p className="text-sm text-gray-500">
                              {(leconSelectionnee.fichier_taille / 1024 / 1024).toFixed(2)} MB
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => telechargerFichier(leconSelectionnee!)}
                        className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        <Download size={18} />
                        <span>Télécharger</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation entre leçons */}
              <div className="flex justify-between items-center pt-6 border-t border-gray-200">
                {lecons.length > 1 && (
                  <>
                    <button
                      onClick={() => {
                        const index = lecons.findIndex(l => l.id === leconSelectionnee.id);
                        if (index > 0) {
                          setLeconSelectionnee(lecons[index - 1]);
                        }
                      }}
                      disabled={lecons.findIndex(l => l.id === leconSelectionnee.id) === 0}
                      className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="rotate-180" size={18} />
                      <span>Leçon précédente</span>
                    </button>
                    <button
                      onClick={() => {
                        const index = lecons.findIndex(l => l.id === leconSelectionnee.id);
                        if (index < lecons.length - 1) {
                          setLeconSelectionnee(lecons[index + 1]);
                        }
                      }}
                      disabled={lecons.findIndex(l => l.id === leconSelectionnee.id) === lecons.length - 1}
                      className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span>Leçon suivante</span>
                      <ChevronRight size={18} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <BookOpen className="mx-auto mb-4 text-gray-400" size={48} />
              <p className="text-gray-600">Sélectionnez une leçon pour commencer</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContenuCours;

