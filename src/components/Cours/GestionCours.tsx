import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Search, Filter, Edit, Trash2, Eye, Upload, Download, Play, FileText, Image, Video, Loader2, List, User, Clock } from 'lucide-react';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import { coursAPI, referencesAPI, ressourcesAPI } from '../../lib/api';
import GestionLecons from './GestionLecons';
import ContenuCours from './ContenuCours';

interface Cours {
  id: string | number;
  titre: string;
  matiere: string;
  niveau: string;
  description: string;
  duree: number;
  prix: number;
  statut: 'brouillon' | 'publie' | 'archive';
  nombreEleves: number;
  evaluation: number;
  dateCreation: Date;
  ressources: Ressource[];
}

interface Ressource {
  id: string;
  nom: string;
  type: 'document' | 'video' | 'image' | 'audio';
  taille: string;
  url: string;
  dateAjout: Date;
}

interface Matiere {
  id: number;
  nom: string;
}

interface NiveauScolaire {
  id: number;
  nom: string;
}

interface GestionCoursProps {
  onNavigation?: (onglet: string) => void;
}

const GestionCours: React.FC<GestionCoursProps> = ({ onNavigation }) => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [recherche, setRecherche] = useState('');
  const [filtreMatiere, setFiltreMatiere] = useState('tous');
  const [filtreStatut, setFiltreStatut] = useState('tous');
  const [modalNouveauCours, setModalNouveauCours] = useState(false);
  const [modalRessources, setModalRessources] = useState<string | null>(null);
  const [coursSelectionne, setCoursSelectionne] = useState<Cours | null>(null);
  const [cours, setCours] = useState<Cours[]>([]);
  const [matieres, setMatieres] = useState<Matiere[]>([]);
  const [niveaux, setNiveaux] = useState<NiveauScolaire[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [ressourcesCours, setRessourcesCours] = useState<Record<string, Ressource[]>>({});
  const [modalUpload, setModalUpload] = useState(false);
  const [uploadEnCours, setUploadEnCours] = useState(false);
  const [fichierSelectionne, setFichierSelectionne] = useState<File | null>(null);
  const [typeRessource, setTypeRessource] = useState<'document' | 'video' | 'image' | 'audio'>('document');
  const [nomRessource, setNomRessource] = useState('');
  const [descriptionRessource, setDescriptionRessource] = useState('');
  const [visibleEleve, setVisibleEleve] = useState(true);
  const [modalLecons, setModalLecons] = useState<string | null>(null);
  const [modalContenuCours, setModalContenuCours] = useState<string | null>(null);

  const [nouveauCours, setNouveauCours] = useState({
    titre: '',
    matiere_id: '',
    niveau_id: '',
    description: '',
    duree: 60,
    prix: 0
  });

  // Charger les données depuis l'API
  useEffect(() => {
    chargerDonnees();
  }, []);

  const chargerDonnees = async () => {
    try {
      setChargement(true);
      setErreur(null);

      let matieresDisponibles: Matiere[] = [];
      let niveauxDisponibles: NiveauScolaire[] = [];

      // Charger les matières et niveaux directement depuis l'API
      try {
        const [responseMatieres, responseNiveaux] = await Promise.all([
          referencesAPI.matieres(),
          referencesAPI.niveaux()
        ]);

        matieresDisponibles = (responseMatieres as any).matieres || [];
        niveauxDisponibles = (responseNiveaux as any).niveaux || [];

        setMatieres(matieresDisponibles);
        setNiveaux(niveauxDisponibles);
      } catch (refError) {
        console.warn('Erreur lors du chargement des références:', refError);
        // Si les routes de référence ne fonctionnent pas, essayer de récupérer depuis les cours
        const responseInit = await coursAPI.list({ limite: 100 }) as any;
        const tousCoursInit = responseInit.cours?.data || responseInit.cours || [];

        const matieresUniques = new Map<number, Matiere>();
        const niveauxUniques = new Map<number, NiveauScolaire>();

        tousCoursInit.forEach((c: any) => {
          if (c.matiere && !matieresUniques.has(c.matiere.id)) {
            matieresUniques.set(c.matiere.id, c.matiere);
          }
          if (c.niveaux_scolaires) {
            c.niveaux_scolaires.forEach((n: any) => {
              if (!niveauxUniques.has(n.id)) {
                niveauxUniques.set(n.id, n);
              }
            });
          }
        });

        matieresDisponibles = Array.from(matieresUniques.values());
        niveauxDisponibles = Array.from(niveauxUniques.values());

        setMatieres(matieresDisponibles);
        setNiveaux(niveauxDisponibles);
      }

      // Charger les cours avec filtres
      const params: any = {};
      
      // Pour les tuteurs : charger tous leurs cours par défaut (sauf brouillons qui sont filtrés)
      // Pour les élèves/admins : seulement les cours publiés
      if (utilisateurConnecte?.role === 'tuteur') {
        // Si le filtre statut est 'tous', ne pas envoyer de paramètre statut
        // pour que le backend retourne tous les cours du tuteur
        // Sinon, appliquer le filtre sélectionné
        if (filtreStatut !== 'tous') {
          params.statut = filtreStatut;
        }
        // Ne pas envoyer statut si 'tous' est sélectionné - le backend retournera tous les cours du tuteur
      } else {
        params.statut = 'publie';
      }

      if (filtreMatiere !== 'tous') {
        const matiereTrouvee = matieresDisponibles.find((m: Matiere) => m.nom === filtreMatiere);
        if (matiereTrouvee) {
          params.matiere_id = matiereTrouvee.id;
        }
      }

      if (recherche) {
        params.recherche = recherche;
      }
      
      console.log('Chargement des cours avec params:', params);
      console.log('Rôle utilisateur:', utilisateurConnecte?.role);

      const responseCours = await coursAPI.list(params) as any;
      const coursRecus = responseCours.cours?.data || responseCours.cours || [];

      console.log('Cours reçus de l\'API:', coursRecus.length, coursRecus.map((c: any) => ({ id: c.id, titre: c.titre, statut: c.statut })));

      // Adapter les données de l'API
      const coursAdaptes: Cours[] = coursRecus
        .filter((c: any) => {
          // Filtrer les cours en brouillon - ne pas les afficher
          return c.statut !== 'brouillon';
        })
        .map((c: any) => ({
          id: c.id,
          titre: c.titre,
          matiere: c.matiere?.nom || 'Non définie',
          niveau: c.niveaux_scolaires?.[0]?.nom || c.niveauxScolaires?.[0]?.nom || 'Non défini',
          description: c.description || '',
          duree: c.duree_minutes || c.duree || 60, // Backend envoie "duree_minutes"
          prix: parseFloat(c.prix) || 0,
          statut: c.statut || 'publie', // Par défaut publié au lieu de brouillon
          nombreEleves: c.nombre_eleves || 0,
          evaluation: c.note_moyenne || 0,
          dateCreation: new Date(c.created_at),
          ressources: c.ressources?.map((r: any) => ({
            id: r.id.toString(),
            nom: r.nom || r.fichier || 'Ressource',
            type: r.type || 'document',
            taille: r.taille || '0 KB',
            url: r.url || '#',
            dateAjout: new Date(r.created_at)
          })) || []
        }));

      setCours(coursAdaptes);

    } catch (error: any) {
      console.error('Erreur lors du chargement des cours:', error);
      setErreur(error.message || 'Erreur lors du chargement des cours');
    } finally {
      setChargement(false);
    }
  };

  // Recharger quand les filtres changent
  useEffect(() => {
    if (!chargement) {
      chargerDonnees();
    }
  }, [filtreStatut, filtreMatiere, recherche]);

  const obtenirCouleurStatut = (statut: string) => {
    switch (statut) {
      case 'publie': return 'bg-green-100 text-green-800';
      case 'archive': return 'bg-gray-100 text-gray-800';
      default: return 'bg-green-100 text-green-800'; // Par défaut, considérer comme publié
    }
  };

  const formaterStatut = (statut: string) => {
    switch (statut) {
      case 'publie': return 'Publié';
      case 'archive': return 'Archivé';
      default: return 'Publié'; // Par défaut, considérer comme publié
    }
  };

  const chargerRessourcesCours = async (coursId: string | number) => {
    try {
      const response = await ressourcesAPI.list({ cours_id: coursId });
      if (response.success && response.ressources) {
        const ressourcesAdaptees: Ressource[] = response.ressources.map((r: any) => ({
          id: r.id.toString(),
          nom: r.titre || r.nom_fichier || r.fichier_nom || 'Ressource',
          type: r.type || r.type_fichier || 'document',
          taille: r.taille_formatee || r.fichier_taille || '0 KB',
          url: r.url_fichier || r.fichier_url || '#',
          dateAjout: new Date(r.created_at)
        }));
        setRessourcesCours(prev => ({ ...prev, [coursId]: ressourcesAdaptees }));
      }
    } catch (error: any) {
      console.error('Erreur lors du chargement des ressources:', error);
    }
  };

  const ouvrirModalRessources = (coursId: string) => {
    setModalRessources(coursId);
    chargerRessourcesCours(coursId);
  };

  const gererUploadFichier = async () => {
    if (!fichierSelectionne || !modalRessources) {
      setErreur('Veuillez sélectionner un fichier');
      return;
    }

    if (!nomRessource.trim()) {
      setErreur('Veuillez entrer un nom pour la ressource');
      return;
    }

    try {
      setUploadEnCours(true);
      setErreur(null);

      const donnees = {
        cours_id: modalRessources,
        nom_fichier: nomRessource,
        type_fichier: typeRessource,
        description: descriptionRessource || null,
        visible_eleve: visibleEleve,
      };

      const response = await ressourcesAPI.create(donnees, fichierSelectionne);
      
      if (response.success) {
        setModalUpload(false);
        setFichierSelectionne(null);
        setNomRessource('');
        setDescriptionRessource('');
        setTypeRessource('document');
        setVisibleEleve(true);
        await chargerRessourcesCours(modalRessources);
      } else {
        setErreur(response.message || 'Erreur lors de l\'upload');
      }
    } catch (error: any) {
      console.error('Erreur lors de l\'upload:', error);
      setErreur(error.message || 'Erreur lors de l\'upload du fichier');
    } finally {
      setUploadEnCours(false);
    }
  };

  const gererSuppressionRessource = async (ressourceId: string, coursId: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette ressource ?')) {
      return;
    }

    try {
      const response = await ressourcesAPI.delete(ressourceId);
      if (response.success) {
        await chargerRessourcesCours(coursId);
      } else {
        setErreur(response.message || 'Erreur lors de la suppression');
      }
    } catch (error: any) {
      console.error('Erreur lors de la suppression:', error);
      setErreur(error.message || 'Erreur lors de la suppression de la ressource');
    }
  };

  const formaterTailleFichier = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const obtenirIconeRessource = (type: string) => {
    switch (type) {
      case 'document': return <FileText size={16} className="text-red-600" />;
      case 'video': return <Video size={16} className="text-blue-600" />;
      case 'image': return <Image size={16} className="text-green-600" />;
      default: return <FileText size={16} className="text-gray-600" />;
    }
  };

  const gererCreationCours = async () => {
    try {
      setErreur(null);
      
      // Validation des champs requis
      if (!nouveauCours.titre || !nouveauCours.titre.trim()) {
        setErreur('Le titre du cours est obligatoire');
        return;
      }

      if (!nouveauCours.matiere_id) {
        setErreur('Veuillez sélectionner une matière');
        return;
      }

      if (!nouveauCours.niveau_id) {
        setErreur('Veuillez sélectionner un niveau scolaire');
        return;
      }

      if (!nouveauCours.description || !nouveauCours.description.trim()) {
        setErreur('La description du cours est obligatoire');
        return;
      }

      if (!nouveauCours.duree || nouveauCours.duree < 15) {
        setErreur('La durée doit être d\'au moins 15 minutes');
        return;
      }

      if (nouveauCours.duree > 480) {
        setErreur('La durée ne peut pas dépasser 8 heures (480 minutes)');
        return;
      }

      if (nouveauCours.prix < 0) {
        setErreur('Le prix ne peut pas être négatif');
        return;
      }

      const donneesCours = {
        titre: nouveauCours.titre.trim(),
        matiere_id: parseInt(nouveauCours.matiere_id),
        niveaux_ids: [parseInt(nouveauCours.niveau_id)], // Note: backend attend "niveaux_ids" (pluriel)
        description: nouveauCours.description.trim(),
        duree_minutes: parseInt(nouveauCours.duree.toString()), // Backend attend "duree_minutes"
        prix: parseFloat(nouveauCours.prix.toString()) || 0,
        statut: coursSelectionne ? coursSelectionne.statut : 'publie' // Publier directement les nouveaux cours
      };

      if (coursSelectionne) {
        // Mode édition
        await coursAPI.update(coursSelectionne.id, donneesCours);
      } else {
        // Mode création
        await coursAPI.create(donneesCours);
      }

      setModalNouveauCours(false);
      setCoursSelectionne(null);
      setNouveauCours({
        titre: '',
        matiere_id: '',
        niveau_id: '',
        description: '',
        duree: 60,
        prix: 0
      });
      setErreur(null);
      // Recharger les cours après la création/modification
      await chargerDonnees();
    } catch (error: any) {
      console.error('Erreur lors de la création/modification du cours:', error);
      const messageErreur = error?.response?.data?.message 
        || error?.response?.data?.errors 
        || error?.message 
        || 'Erreur lors de la création/modification du cours';
      setErreur(typeof messageErreur === 'string' ? messageErreur : JSON.stringify(messageErreur));
    }
  };

  const modifierCours = (cours: Cours) => {
    setCoursSelectionne(cours);
    setNouveauCours({
      titre: cours.titre,
      matiere_id: matieres.find(m => m.nom === cours.matiere)?.id.toString() || '',
      niveau_id: niveaux.find(n => n.nom === cours.niveau)?.id.toString() || '',
      description: cours.description || '',
      duree: cours.duree || 60,
      prix: cours.prix || 0
    });
    setModalNouveauCours(true);
  };

  const supprimerCours = async (coursId: string | number) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce cours ? Cette action est irréversible.')) {
      return;
    }

    try {
      await coursAPI.delete(coursId);
      chargerDonnees();
    } catch (error: any) {
      console.error('Erreur lors de la suppression du cours:', error);
      setErreur(error.message || 'Erreur lors de la suppression du cours');
    }
  };

  // Les filtres sont gérés côté API, donc on affiche directement les cours reçus
  const coursFiltres = cours;

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          <div className="flex-1 min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center">
              <BookOpen className="mr-2 sm:mr-3 text-blue-600 flex-shrink-0" size={24} />
              <span className="truncate">
                {utilisateurConnecte?.role === 'tuteur'
                  ? 'Mes Cours'
                  : utilisateurConnecte?.role === 'admin'
                  ? 'Gestion des Cours'
                  : 'Cours Disponibles'}
              </span>
            </h2>
            <p className="text-sm sm:text-base text-gray-600 mt-1">
              {utilisateurConnecte?.role === 'tuteur'
                ? 'Créez et gérez vos cours en ligne'
                : utilisateurConnecte?.role === 'admin'
                ? 'Gérez tous les cours de la plateforme'
                : 'Découvrez les cours disponibles'
              }
            </p>
          </div>

          {utilisateurConnecte?.role === 'tuteur' && (
            <button
              onClick={() => {
                setCoursSelectionne(null);
                setNouveauCours({
                  titre: '',
                  matiere_id: '',
                  niveau_id: '',
                  description: '',
                  duree: 60,
                  prix: 0
                });
                setModalNouveauCours(true);
              }}
              className="flex items-center justify-center space-x-2 px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-95 transition-all duration-200 shadow-sm hover:shadow-md font-medium text-sm sm:text-base w-full sm:w-auto"
            >
              <Plus size={18} className="sm:w-5 sm:h-5" />
              <span className="whitespace-nowrap">Nouveau Cours</span>
            </button>
          )}
        </div>
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:items-center sm:space-x-4">
          <div className="flex-1 w-full">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
              <input
                type="text"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                className="block w-full pl-9 sm:pl-10 pr-3 py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Rechercher un cours..."
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3">
            <div className="flex items-center space-x-2">
              <Filter className="text-gray-400 hidden sm:block" size={20} />
              <select
                value={filtreMatiere}
                onChange={(e) => setFiltreMatiere(e.target.value)}
                className="flex-1 sm:flex-none border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="tous">Toutes les matières</option>
                {matieres.map(matiere => (
                  <option key={matiere.id} value={matiere.nom}>{matiere.nom}</option>
                ))}
              </select>
            </div>

            {(utilisateurConnecte?.role === 'tuteur' || utilisateurConnecte?.role === 'admin') && (
              <select
                value={filtreStatut}
                onChange={(e) => setFiltreStatut(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="tous">Tous les statuts</option>
                <option value="publie">Publiés</option>
                <option value="archive">Archivés</option>
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Messages d'erreur */}
      {erreur && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {erreur}
        </div>
      )}

      {/* Liste des cours */}
      {chargement ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="animate-spin text-blue-600" size={48} />
          <span className="ml-3 text-gray-600">Chargement des cours...</span>
        </div>
      ) : coursFiltres.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <BookOpen className="mx-auto mb-4 text-gray-400" size={64} />
          <p className="text-gray-600 text-lg">Aucun cours trouvé</p>
          {(utilisateurConnecte?.role === 'tuteur' || utilisateurConnecte?.role === 'admin') && (
            <button
              onClick={() => setModalNouveauCours(true)}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Créer votre premier cours
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
          {coursFiltres.map((coursItem) => (
            <div key={coursItem.id} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow flex flex-col">
              <div className="p-4 sm:p-5 flex flex-col flex-1">
                {/* En-tête avec titre et statut */}
                <div className="mb-3">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-base font-semibold text-gray-900 line-clamp-2 flex-1 min-w-0" title={coursItem.titre}>
                      {coursItem.titre}
                    </h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap flex-shrink-0 ${obtenirCouleurStatut(coursItem.statut)}`}>
                      {formaterStatut(coursItem.statut)}
                    </span>
                  </div>
                  
                  {/* Matière et niveau */}
                  <div className="flex items-center flex-wrap gap-1.5 text-xs sm:text-sm text-gray-600">
                    <span className="truncate max-w-[120px]" title={coursItem.matiere}>{coursItem.matiere}</span>
                    <span className="text-gray-300 flex-shrink-0">•</span>
                    <span className="truncate max-w-[100px]" title={coursItem.niveau || 'Non défini'}>
                      {coursItem.niveau || 'Non défini'}
                    </span>
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs sm:text-sm text-gray-600 mb-4 line-clamp-3 flex-1 min-h-[60px]" title={coursItem.description}>
                  {coursItem.description}
                </p>

                {/* Informations du cours */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center text-gray-500">
                      <Clock size={14} className="mr-1.5 text-gray-400" />
                      <span>{coursItem.duree} min</span>
                    </div>
                    <span className="font-semibold text-blue-600 whitespace-nowrap">
                      {coursItem.prix.toLocaleString()} CFA
                    </span>
                  </div>

                  {coursItem.statut === 'publie' && (
                    <div className="flex items-center justify-between text-xs sm:text-sm text-gray-500 pt-2 border-t border-gray-100">
                      <span className="flex items-center">
                        <User size={14} className="mr-1.5 text-gray-400" />
                        {coursItem.nombreEleves} élève{coursItem.nombreEleves !== 1 ? 's' : ''}
                      </span>
                      <div className="flex items-center">
                        <span className="text-yellow-500">★</span>
                        <span className="ml-1">{coursItem.evaluation || '0'}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Boutons d'action */}
                <div className="mt-auto pt-4 border-t border-gray-100">
                  {utilisateurConnecte?.role === 'eleve' ? (
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => {
                          setModalContenuCours(String(coursItem.id));
                        }}
                        className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                        title="Voir le contenu du cours"
                      >
                        <BookOpen size={12} className="flex-shrink-0" />
                        <span>Voir le contenu</span>
                      </button>
                      <button
                        onClick={() => {
                          if (utilisateurConnecte?.role === 'eleve') {
                            // Stocker l'ID du cours pour le filtre
                            sessionStorage.setItem('coursIdRecherche', String(coursItem.id));
                            // Naviguer vers la page de recherche de tuteurs
                            if (onNavigation) {
                              onNavigation('recherche-tuteurs');
                            } else {
                              // Fallback : utiliser un événement personnalisé
                              window.dispatchEvent(new CustomEvent('navigation', { 
                                detail: { onglet: 'recherche-tuteurs' } 
                              }));
                            }
                          }
                        }}
                        className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs text-green-600 border border-green-600 rounded-lg hover:bg-green-50 transition-colors"
                        title="Trouver un tuteur pour ce cours"
                      >
                        <User size={12} className="flex-shrink-0" />
                        <span>Trouver un tuteur</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => ouvrirModalRessources(String(coursItem.id))}
                        className="flex-1 sm:flex-none flex items-center justify-center space-x-1.5 px-3 py-2 text-xs sm:text-sm text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors min-w-[100px]"
                      >
                        <Eye size={14} />
                        <span>Voir</span>
                      </button>

                      {(utilisateurConnecte?.role === 'tuteur' || utilisateurConnecte?.role === 'admin') && (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setModalLecons(String(coursItem.id))}
                            className="p-2 text-gray-600 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-all duration-200 active:scale-95"
                            title="Gérer les leçons"
                          >
                            <List size={14} />
                          </button>
                          <button
                            onClick={() => modifierCours(coursItem)}
                            className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200 active:scale-95"
                            title="Modifier le cours"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => supprimerCours(coursItem.id)}
                            className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200 active:scale-95"
                            title="Supprimer le cours"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal nouveau cours */}
      {modalNouveauCours && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {coursSelectionne ? 'Modifier le Cours' : 'Créer un Nouveau Cours'}
              </h3>
              <button
                onClick={() => {
                  setModalNouveauCours(false);
                  setCoursSelectionne(null);
                  setErreur(null);
                  setNouveauCours({
                    titre: '',
                    matiere_id: '',
                    niveau_id: '',
                    description: '',
                    duree: 60,
                    prix: 0
                  });
                }}
                className="text-gray-400 hover:text-gray-600 text-2xl font-bold leading-none"
                title="Fermer"
              >
                ×
              </button>
            </div>
            
            <p className="text-sm text-gray-600 mb-4">
              Les champs marqués d'un <span className="text-red-500">*</span> sont obligatoires
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Titre du cours <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={nouveauCours.titre}
                  onChange={(e) => setNouveauCours({ ...nouveauCours, titre: e.target.value })}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: Algèbre linéaire avancée"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Matière <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={nouveauCours.matiere_id}
                    onChange={(e) => setNouveauCours({ ...nouveauCours, matiere_id: e.target.value })}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Sélectionner</option>
                    {matieres.length === 0 ? (
                      <option value="" disabled>Aucune matière disponible</option>
                    ) : (
                      matieres.map(matiere => (
                        <option key={matiere.id} value={matiere.id}>{matiere.nom}</option>
                      ))
                    )}
                  </select>
                  {matieres.length === 0 && (
                    <p className="mt-1 text-xs text-red-500">
                      Aucune matière disponible. Veuillez contacter l'administrateur.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Niveau <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={nouveauCours.niveau_id}
                    onChange={(e) => setNouveauCours({ ...nouveauCours, niveau_id: e.target.value })}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Sélectionner</option>
                    {niveaux.length === 0 ? (
                      <option value="" disabled>Aucun niveau disponible</option>
                    ) : (
                      niveaux.map(niveau => (
                        <option key={niveau.id} value={niveau.id}>{niveau.nom}</option>
                      ))
                    )}
                  </select>
                  {niveaux.length === 0 && (
                    <p className="mt-1 text-xs text-red-500">
                      Aucun niveau disponible. Veuillez contacter l'administrateur.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={nouveauCours.description}
                  onChange={(e) => setNouveauCours({ ...nouveauCours, description: e.target.value })}
                  rows={4}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Décrivez le contenu du cours, les objectifs pédagogiques, les prérequis..."
                />
                <p className="mt-1 text-xs text-gray-500">
                  Décrivez en détail le contenu, les objectifs et les prérequis du cours
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Durée (minutes) <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={nouveauCours.duree}
                    onChange={(e) => setNouveauCours({ ...nouveauCours, duree: parseInt(e.target.value) })}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value={30}>30 minutes</option>
                    <option value={45}>45 minutes</option>
                    <option value={60}>60 minutes</option>
                    <option value={90}>90 minutes</option>
                    <option value={120}>120 minutes</option>
                    <option value={180}>180 minutes</option>
                    <option value={240}>240 minutes (4h)</option>
                  </select>
                  <p className="mt-1 text-xs text-gray-500">
                    Durée minimale: 15 min, maximale: 8h
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Prix (CFA) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={nouveauCours.prix}
                    onChange={(e) => {
                      const valeur = parseInt(e.target.value) || 0;
                      setNouveauCours({ ...nouveauCours, prix: valeur >= 0 ? valeur : 0 });
                    }}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0 (gratuit) ou 5000"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Mettez 0 pour un cours gratuit
                  </p>
                </div>
              </div>
            </div>

            {erreur && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-sm">
                {erreur}
              </div>
            )}

            <div className="flex justify-end space-x-3 mt-6">
              <button
                type="button"
                onClick={() => {
                  setModalNouveauCours(false);
                  setCoursSelectionne(null);
                  setErreur(null);
                  setNouveauCours({
                    titre: '',
                    matiere_id: '',
                    niveau_id: '',
                    description: '',
                    duree: 60,
                    prix: 0
                  });
                }}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 active:scale-95 transition-all duration-200 font-medium"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={gererCreationCours}
                disabled={
                  !nouveauCours.titre.trim() ||
                  !nouveauCours.matiere_id ||
                  !nouveauCours.niveau_id ||
                  !nouveauCours.description.trim() ||
                  nouveauCours.duree < 15 ||
                  nouveauCours.prix < 0
                }
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-95 transition-all duration-200 shadow-sm hover:shadow-md font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {coursSelectionne ? 'Modifier le Cours' : 'Créer le Cours'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal ressources */}
      {modalRessources && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            {(() => {
              const coursActuel = cours.find(c => c.id === modalRessources);
              return (
                <>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Ressources - {coursActuel?.titre}
                    </h3>
                    <button
                      onClick={() => setModalRessources(null)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      ×
                    </button>
                  </div>

                  {utilisateurConnecte?.role === 'tuteur' && (
                    <div className="mb-6">
                      <button
                        onClick={() => setModalUpload(true)}
                        className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <Upload size={20} />
                        <span>Ajouter une ressource</span>
                      </button>
                    </div>
                  )}

                  <div className="space-y-3">
                    {(ressourcesCours[modalRessources] || coursActuel?.ressources || []).map((ressource) => (
                      <div key={ressource.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                        <div className="flex items-center space-x-3">
                          {obtenirIconeRessource(ressource.type)}
                          <div>
                            <p className="font-medium text-gray-900">{ressource.nom}</p>
                            <p className="text-sm text-gray-500">{ressource.taille}</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          {ressource.type === 'video' && (
                            <button className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                              <Play size={16} />
                            </button>
                          )}
                          <a
                            href={ressource.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="Télécharger"
                          >
                            <Download size={16} />
                          </a>
                          {utilisateurConnecte?.role === 'tuteur' && (
                            <button
                              onClick={() => gererSuppressionRessource(ressource.id, modalRessources!)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Supprimer"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}

                    {(!ressourcesCours[modalRessources] || ressourcesCours[modalRessources].length === 0) && 
                     (!coursActuel?.ressources || coursActuel.ressources.length === 0) && (
                      <div className="text-center py-8 text-gray-500">
                        <BookOpen size={48} className="mx-auto mb-4 opacity-50" />
                        <p>Aucune ressource disponible pour ce cours</p>
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Modal upload fichier */}
      {modalUpload && modalRessources && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Ajouter une ressource
              </h3>
              <button
                onClick={() => {
                  setModalUpload(false);
                  setFichierSelectionne(null);
                  setNomRessource('');
                  setDescriptionRessource('');
                  setErreur(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            {erreur && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-sm">
                {erreur}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de la ressource *
                </label>
                <input
                  type="text"
                  value={nomRessource}
                  onChange={(e) => setNomRessource(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: Cours PDF - Chapitre 1"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type de fichier *
                </label>
                <select
                  value={typeRessource}
                  onChange={(e) => setTypeRessource(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="document">Document (PDF, DOC, DOCX, PPT, PPTX)</option>
                  <option value="video">Vidéo (MP4, AVI, MOV)</option>
                  <option value="image">Image (JPG, PNG, GIF)</option>
                  <option value="audio">Audio (MP3, WAV)</option>
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  {typeRessource === 'document' && 'Formats acceptés: PDF, DOC, DOCX, PPT, PPTX, ZIP, RAR'}
                  {typeRessource === 'video' && 'Formats acceptés: MP4, AVI, MOV, WEBM'}
                  {typeRessource === 'image' && 'Formats acceptés: JPG, JPEG, PNG, GIF'}
                  {typeRessource === 'audio' && 'Formats acceptés: MP3, WAV, OGG'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fichier *
                </label>
                <input
                  type="file"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setFichierSelectionne(file);
                      if (!nomRessource) {
                        setNomRessource(file.name);
                      }
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  accept={
                    typeRessource === 'document' ? '.pdf,.doc,.docx,.ppt,.pptx,.zip,.rar' :
                    typeRessource === 'video' ? '.mp4,.avi,.mov,.webm,.mkv' :
                    typeRessource === 'image' ? '.jpg,.jpeg,.png,.gif,.webp' :
                    '.mp3,.wav,.ogg,.m4a'
                  }
                />
                {fichierSelectionne && (
                  <p className="mt-2 text-sm text-gray-600">
                    Fichier sélectionné: {fichierSelectionne.name} ({formaterTailleFichier(fichierSelectionne.size)})
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description (optionnel)
                </label>
                <textarea
                  value={descriptionRessource}
                  onChange={(e) => setDescriptionRessource(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Description de la ressource..."
                />
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="visibleEleve"
                  checked={visibleEleve}
                  onChange={(e) => setVisibleEleve(e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="visibleEleve" className="text-sm font-medium text-gray-700">
                  Visible pour les élèves
                </label>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setModalUpload(false);
                  setFichierSelectionne(null);
                  setNomRessource('');
                  setDescriptionRessource('');
                  setTypeRessource('document');
                  setVisibleEleve(true);
                  setErreur(null);
                }}
                disabled={uploadEnCours}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={gererUploadFichier}
                disabled={uploadEnCours || !fichierSelectionne || !nomRessource.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center space-x-2"
              >
                {uploadEnCours && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Ajouter la ressource</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal gestion des leçons */}
      {modalLecons && (
        <GestionLecons
          coursId={modalLecons}
          onClose={() => setModalLecons(null)}
        />
      )}

      {/* Modal contenu du cours (pour les élèves) */}
      {modalContenuCours && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-7xl w-full max-h-[90vh] overflow-hidden">
            <ContenuCours
              coursId={modalContenuCours}
              onClose={() => setModalContenuCours(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionCours;