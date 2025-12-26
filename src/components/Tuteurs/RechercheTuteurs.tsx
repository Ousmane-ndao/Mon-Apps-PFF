import React, { useState, useEffect } from 'react';
import { Search, Filter, Star, MapPin, Clock, DollarSign, BookOpen, User, Video, MessageSquare, Heart, Users, Loader2, Info } from 'lucide-react';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import { tuteursAPI, referencesAPI, sessionsAPI, coursAPI } from '../../lib/api';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface Tuteur {
  id: string;
  userId?: string; // ID de l'utilisateur pour les messages
  nom: string;
  prenom: string;
  avatar?: string;
  specialites: string[];
  niveauxAcceptes: string[];
  evaluationMoyenne: number;
  nombreEvaluations: number;
  tarifHoraire: number;
  experience: string;
  presentation: string;
  languesEnseignees: string[];
  disponible: boolean;
  prochainCreneau?: Date;
  nombreSessionsTotal: number;
  localisation: string;
  verifie: boolean;
}

interface FiltresRecherche {
  matiere: string;
  niveau: string;
  cours: string; // Filtrer par cours spécifique
  tarifMin: number;
  tarifMax: number;
  noteMin: number;
  disponibilite: 'tous' | 'maintenant' | 'aujourd_hui' | 'cette_semaine';
  langue: string;
  typeSession: 'tous' | 'individuel' | 'groupe';
}

interface RechercheTuteursProps {
  onNavigation?: (onglet: string, params?: any) => void;
}

const RechercheTuteurs: React.FC<RechercheTuteursProps> = ({ onNavigation }) => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [tuteurs, setTuteurs] = useState<Tuteur[]>([]);
  const [tuteursAffiches, setTuteursAffiches] = useState<Tuteur[]>([]);
  const [recherche, setRecherche] = useState('');
  const [filtresOuverts, setFiltresOuverts] = useState(false);
  const [tuteursFavoris, setTuteursFavoris] = useState<string[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [tuteurProfil, setTuteurProfil] = useState<any>(null);
  const [modalProfil, setModalProfil] = useState(false);
  const [matieres, setMatieres] = useState<string[]>([]);
  const [niveaux, setNiveaux] = useState<string[]>([]);
  const [coursDisponibles, setCoursDisponibles] = useState<any[]>([]);
  
  const [filtres, setFiltres] = useState<FiltresRecherche>({
    matiere: '',
    niveau: '',
    cours: '',
    tarifMin: 0,
    tarifMax: 50000,
    noteMin: 0,
    disponibilite: 'tous',
    langue: '',
    typeSession: 'tous'
  });
  const [tri, setTri] = useState<'note' | 'prix_croissant' | 'prix_decroissant' | 'nom' | 'evaluations'>('note');
  const [localisationRecherche, setLocalisationRecherche] = useState('');

  // Charger les matières, niveaux et cours une seule fois au montage
  useEffect(() => {
    const chargerReferences = async () => {
      try {
        const [responseMatieres, responseNiveaux, responseCours] = await Promise.all([
          referencesAPI.matieres(),
          referencesAPI.niveaux(),
          coursAPI.list({ statut: 'publie' })
        ]);

        const matieresRecues = responseMatieres.matieres || [];
        const niveauxRecus = responseNiveaux.niveaux || [];
        const coursRecus = responseCours.cours?.data || responseCours.cours || [];
        
        setMatieres(matieresRecues.map((m: any) => m.nom));
        setNiveaux(niveauxRecus.map((n: any) => n.nom));
        setCoursDisponibles(coursRecus);

        // Vérifier s'il y a un coursIdRecherche dans sessionStorage (venant de GestionCours)
        const coursIdRecherche = sessionStorage.getItem('coursIdRecherche');
        if (coursIdRecherche && coursRecus.length > 0) {
          // Trouver le cours correspondant
          const coursTrouve = coursRecus.find((c: any) => String(c.id) === coursIdRecherche);
          if (coursTrouve) {
            // Pré-remplir le filtre de cours
            setFiltres(prev => ({
              ...prev,
              cours: coursIdRecherche
            }));
            // Nettoyer sessionStorage après utilisation
            sessionStorage.removeItem('coursIdRecherche');
          }
        }
      } catch (error) {
        console.error('Erreur lors du chargement des références:', error);
      }
    };

    chargerReferences();
  }, []);

  // Charger les tuteurs depuis l'API
  useEffect(() => {
    chargerDonnees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recherche, filtres.matiere, filtres.niveau, filtres.cours, filtres.tarifMin, filtres.tarifMax, filtres.noteMin, filtres.langue, tri, localisationRecherche]);

  const chargerDonnees = async () => {
    try {
      setChargement(true);
      setErreur(null);

      // Préparer les paramètres de recherche pour l'API
      const paramsAPI: any = {};
      
      if (recherche) {
        paramsAPI.recherche = recherche;
      }
      
      if (filtres.matiere) {
        // Utiliser les matières déjà chargées ou les charger si nécessaire
        if (matieres.length > 0) {
          paramsAPI.matiere = filtres.matiere;
        } else {
          const responseMatieres = await referencesAPI.matieres();
          const matieresRecues = responseMatieres.matieres || [];
          const matiereTrouvee = matieresRecues.find((m: any) => m.nom === filtres.matiere);
          if (matiereTrouvee) {
            paramsAPI.matiere = matiereTrouvee.nom;
          }
        }
      }
      
      if (filtres.niveau) {
        paramsAPI.niveau = filtres.niveau;
      }

      // Filtrer par cours spécifique : trouver le tuteur qui a créé ce cours
      if (filtres.cours) {
        paramsAPI.cours_id = filtres.cours;
      }
      
      if (filtres.tarifMin > 0) {
        paramsAPI.tarif_min = filtres.tarifMin;
      }
      
      if (filtres.tarifMax < 50000) {
        paramsAPI.tarif_max = filtres.tarifMax;
      }
      
      if (filtres.noteMin > 0) {
        paramsAPI.note_min = filtres.noteMin;
      }

      // Ajouter le tri
      paramsAPI.tri = tri;
      paramsAPI.ordre = tri === 'prix_croissant' ? 'asc' : 'desc';

      // Ajouter la localisation
      if (localisationRecherche) {
        paramsAPI.localisation = localisationRecherche;
      }

      // Ajouter la langue
      if (filtres.langue) {
        paramsAPI.langue = filtres.langue;
      }

      // Charger les tuteurs avec une limite plus élevée
      // Ne pas filtrer par vérification pour voir tous les tuteurs actifs
      const responseTuteurs = await tuteursAPI.list({
        ...paramsAPI,
        per_page: 100 // Demander jusqu'à 100 tuteurs par page
      });
      
      console.log('Réponse API tuteurs:', responseTuteurs);
      console.log('Total tuteurs dans la réponse:', responseTuteurs.tuteurs?.total || responseTuteurs.tuteurs?.length || 'N/A');
      console.log('Tuteurs reçus (data):', responseTuteurs.tuteurs?.data);
      console.log('Tuteurs reçus (direct):', responseTuteurs.tuteurs);
      
      // Gérer la pagination : extraire les données de la réponse paginée
      let tuteursRecus: any[] = [];
      if (responseTuteurs.tuteurs) {
        if (Array.isArray(responseTuteurs.tuteurs)) {
          // Si c'est directement un tableau
          tuteursRecus = responseTuteurs.tuteurs;
        } else if (responseTuteurs.tuteurs.data) {
          // Si c'est une réponse paginée Laravel
          tuteursRecus = responseTuteurs.tuteurs.data;
          console.log('Total pages:', responseTuteurs.tuteurs.last_page);
          console.log('Page actuelle:', responseTuteurs.tuteurs.current_page);
          console.log('Total tuteurs:', responseTuteurs.tuteurs.total);
        } else {
          // Fallback
          tuteursRecus = [];
        }
      }
      
      console.log('Nombre de tuteurs après extraction:', tuteursRecus.length);

      // Charger les prochaines sessions disponibles pour chaque tuteur (optimisé)
      // Au lieu de faire un appel API par tuteur, on charge toutes les sessions programmées et on filtre
      const toutesSessionsResponse = await sessionsAPI.list({
        statut: 'programmee',
        limite: 100,
        tri: 'date_heure_debut',
        ordre: 'asc'
      });
      
      const toutesSessions = toutesSessionsResponse.sessions?.data || toutesSessionsResponse.sessions || [];
      
      // Créer un map des prochaines sessions par tuteur
      const sessionsParTuteur = new Map<number, any>();
      toutesSessions.forEach((s: any) => {
        if (!s.eleve_id && s.tuteur_id) {
          const tuteurId = s.tuteur_id;
          if (!sessionsParTuteur.has(tuteurId)) {
            sessionsParTuteur.set(tuteurId, s);
          }
        }
      });

      // Mapper les tuteurs avec leurs détails
      // Filtrer d'abord les tuteurs qui ont un user valide
      const tuteursValides = tuteursRecus.filter((t: any) => {
        const aUser = t.user && (t.user.nom || t.user.prenom);
        if (!aUser) {
          console.warn('Tuteur sans user valide:', t.id, t);
        }
        return aUser;
      });
      
      console.log('Tuteurs valides (avec user):', tuteursValides.length, 'sur', tuteursRecus.length);
      
      const tuteursAvecDetails = tuteursValides.map((t: any) => {
          const prochaineSessionData = sessionsParTuteur.get(t.id);
          const prochaineSession = prochaineSessionData 
            ? new Date(prochaineSessionData.date_heure_debut)
            : undefined;

          // Extraire les spécialités (matières) du tuteur
          const specialites = t.specialites?.map((s: any) => s.nom || s) || [];
          
          // Extraire les niveaux acceptés
          const niveauxAcceptes = t.niveaux_acceptes || [];

          // Calculer le tarif moyen (ou utiliser tarif_horaire_min/max)
          const tarifHoraire = t.tarif_horaire_min 
            ? (parseFloat(t.tarif_horaire_min) + parseFloat(t.tarif_horaire_max || t.tarif_horaire_min)) / 2
            : 5000; // Tarif par défaut

                 return {
                   id: t.id.toString(),
                   userId: t.user?.id?.toString(), // ID de l'utilisateur pour les messages
                   nom: t.user?.nom || '',
                   prenom: t.user?.prenom || '',
                   avatar: t.user?.avatar_url,
                   specialites: specialites,
                   niveauxAcceptes: niveauxAcceptes,
                   evaluationMoyenne: parseFloat(t.evaluation_moyenne || 0),
                   nombreEvaluations: parseInt(t.nombre_evaluations || 0),
                   tarifHoraire: tarifHoraire,
                   experience: t.experience || '',
                   presentation: t.presentation || 'Tuteur expérimenté et passionné.',
                   languesEnseignees: t.langues_enseignees || ['Français'],
                   disponible: !!prochaineSession,
                   prochainCreneau: prochaineSession,
                   nombreSessionsTotal: parseInt(t.nombre_sessions_total || 0),
                   localisation: t.user?.ville || 'Dakar', // Utiliser ville si disponible
                   verifie: t.verifie || false
                 };
      });
      
      console.log('Tuteurs avec détails mappés:', tuteursAvecDetails.length);

      setTuteurs(tuteursAvecDetails);
      setTuteursAffiches(tuteursAvecDetails);

    } catch (error: any) {
      console.error('Erreur lors du chargement des tuteurs:', error);
      setErreur(error.message || 'Erreur lors du chargement des tuteurs');
    } finally {
      setChargement(false);
    }
  };

  // Le filtrage est maintenant fait côté serveur via l'API
  // On peut ajouter un filtrage client supplémentaire si nécessaire
  useEffect(() => {
    let tuteursFiltres = [...tuteurs];

    // Filtrage client supplémentaire (langue, disponibilité)
    tuteursFiltres = tuteursFiltres.filter(tuteur => {
      const correspondLangue = filtres.langue === '' || tuteur.languesEnseignees.includes(filtres.langue);
      
      let correspondDisponibilite = true;
      if (filtres.disponibilite === 'maintenant') {
        correspondDisponibilite = tuteur.disponible;
      } else if (filtres.disponibilite === 'aujourd_hui') {
        correspondDisponibilite = tuteur.prochainCreneau ? 
          tuteur.prochainCreneau.toDateString() === new Date().toDateString() : false;
      } else if (filtres.disponibilite === 'cette_semaine') {
        if (tuteur.prochainCreneau) {
          const semaine = new Date();
          semaine.setDate(semaine.getDate() + 7);
          correspondDisponibilite = tuteur.prochainCreneau <= semaine;
        } else {
          correspondDisponibilite = false;
        }
      }

      return correspondLangue && correspondDisponibilite;
    });

    // Tri par pertinence (note, nombre d'évaluations, disponibilité)
    tuteursFiltres.sort((a, b) => {
      if (a.disponible && !b.disponible) return -1;
      if (!a.disponible && b.disponible) return 1;
      if (a.evaluationMoyenne !== b.evaluationMoyenne) return b.evaluationMoyenne - a.evaluationMoyenne;
      return b.nombreEvaluations - a.nombreEvaluations;
    });

    setTuteursAffiches(tuteursFiltres);
  }, [tuteurs, filtres.langue, filtres.disponibilite]);

  const langues = ['Français', 'Anglais', 'Espagnol', 'Wolof', 'Arabe'];

  const gererChangementFiltre = (cle: keyof FiltresRecherche, valeur: any) => {
    setFiltres(prev => ({ ...prev, [cle]: valeur }));
  };

  const basculerFavori = (tuteurId: string) => {
    setTuteursFavoris(prev => 
      prev.includes(tuteurId) 
        ? prev.filter(id => id !== tuteurId)
        : [...prev, tuteurId]
    );
  };

  const reinitialiserFiltres = () => {
    setFiltres({
      matiere: '',
      niveau: '',
      cours: '',
      tarifMin: 0,
      tarifMax: 50000,
      noteMin: 0,
      disponibilite: 'tous',
      langue: '',
      typeSession: 'tous'
    });
    setTri('note');
    setLocalisationRecherche('');
  };

  const obtenirInitiales = (prenom: string, nom: string) => {
    return `${prenom[0]}${nom[0]}`.toUpperCase();
  };

  const formaterTarif = (tarif: number) => {
    return `${tarif.toLocaleString()} CFA/h`;
  };

  if (chargement) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="flex items-center space-x-3">
          <Loader2 className="animate-spin text-blue-600" size={32} />
          <span className="text-gray-600">Chargement des tuteurs...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Message de guidance pour les élèves */}
      {utilisateurConnecte?.role === 'eleve' && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-6">
          <div className="flex items-start space-x-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Info className="text-blue-600" size={24} />
              </div>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Comment réserver un cours ? Suivez ces étapes
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-semibold text-sm">
                    1
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">Trouver un tuteur</p>
                    <p className="text-xs text-gray-600 mt-1">Recherchez un tuteur qui enseigne le cours</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-semibold text-sm">
                    2
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">Réserver</p>
                    <p className="text-xs text-gray-600 mt-1">Réservez une session avec le tuteur</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-gray-300 text-white rounded-full flex items-center justify-center font-semibold text-sm">
                    3
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">Payer</p>
                    <p className="text-xs text-gray-600 mt-1">Effectuez le paiement pour confirmer</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-gray-300 text-white rounded-full flex items-center justify-center font-semibold text-sm">
                    4
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">Accéder</p>
                    <p className="text-xs text-gray-600 mt-1">Accédez au contenu complet du cours</p>
                  </div>
                </div>
              </div>
              <div className="mt-4 p-3 bg-blue-100 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Étape actuelle :</strong> Vous êtes à l'étape 1 - Recherchez un tuteur ci-dessous. Une fois que vous avez trouvé un tuteur, cliquez sur "Réserver" pour passer à l'étape suivante.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center">
              <Search className="mr-3 text-blue-600" size={28} />
              Recherche de Tuteurs
            </h2>
            <p className="text-gray-600 mt-1">
              Trouvez le tuteur parfait parmi {tuteurs.length} professionnels qualifiés
            </p>
          </div>
          
          <div className="flex items-center space-x-3">
            <span className="text-sm text-gray-600">
              {tuteursAffiches.length} tuteur{tuteursAffiches.length > 1 ? 's' : ''} trouvé{tuteursAffiches.length > 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col space-y-4">
          {/* Recherche principale */}
          <div className="flex flex-col md:flex-row space-y-3 md:space-y-0 md:space-x-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
                placeholder="Rechercher par nom, matière ou spécialité..."
              />
            </div>
            <button
              onClick={() => setFiltresOuverts(!filtresOuverts)}
              className={`flex items-center space-x-2 px-6 py-3 border rounded-lg transition-colors ${
                filtresOuverts ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Filter size={20} />
              <span>Filtres</span>
            </button>
          </div>

          {/* Filtres avancés */}
          {filtresOuverts && (
            <div className="border-t pt-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Matière</label>
                  <select
                    value={filtres.matiere}
                    onChange={(e) => gererChangementFiltre('matiere', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Toutes les matières</option>
                    {matieres.map(matiere => (
                      <option key={matiere} value={matiere}>{matiere}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Niveau</label>
                  <select
                    value={filtres.niveau}
                    onChange={(e) => gererChangementFiltre('niveau', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Tous les niveaux</option>
                    {niveaux.map(niveau => (
                      <option key={niveau} value={niveau}>{niveau}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cours</label>
                  <select
                    value={filtres.cours}
                    onChange={(e) => gererChangementFiltre('cours', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Tous les cours</option>
                    {coursDisponibles.map((cours: any) => (
                      <option key={cours.id} value={cours.id?.toString()}>
                        {cours.titre} - {cours.matiere?.nom || 'Matière'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Note minimum</label>
                  <select
                    value={filtres.noteMin}
                    onChange={(e) => gererChangementFiltre('noteMin', parseFloat(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value={0}>Toutes les notes</option>
                    <option value={4.5}>4.5+ étoiles</option>
                    <option value={4.0}>4.0+ étoiles</option>
                    <option value={3.5}>3.5+ étoiles</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Disponibilité</label>
                  <select
                    value={filtres.disponibilite}
                    onChange={(e) => gererChangementFiltre('disponibilite', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="tous">Tous</option>
                    <option value="maintenant">Disponible maintenant</option>
                    <option value="aujourd_hui">Aujourd'hui</option>
                    <option value="cette_semaine">Cette semaine</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tarif minimum (CFA/h)</label>
                  <input
                    type="number"
                    value={filtres.tarifMin}
                    onChange={(e) => gererChangementFiltre('tarifMin', parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tarif maximum (CFA/h)</label>
                  <input
                    type="number"
                    value={filtres.tarifMax}
                    onChange={(e) => gererChangementFiltre('tarifMax', parseInt(e.target.value) || 50000)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Langue</label>
                  <select
                    value={filtres.langue}
                    onChange={(e) => gererChangementFiltre('langue', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Toutes les langues</option>
                    {langues.map(langue => (
                      <option key={langue} value={langue}>{langue}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Localisation</label>
                  <input
                    type="text"
                    value={localisationRecherche}
                    onChange={(e) => setLocalisationRecherche(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Ex: Dakar, Thiès..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Trier par</label>
                  <select
                    value={tri}
                    onChange={(e) => setTri(e.target.value as any)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="note">Note (décroissante)</option>
                    <option value="prix_croissant">Prix (croissant)</option>
                    <option value="prix_decroissant">Prix (décroissant)</option>
                    <option value="nom">Nom (A-Z)</option>
                    <option value="evaluations">Nombre d'évaluations</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={reinitialiserFiltres}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Réinitialiser
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Message d'erreur */}
      {erreur && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {erreur}
        </div>
      )}

      {/* Liste des tuteurs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {tuteursAffiches.map((tuteur) => (
          <div key={tuteur.id} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
            <div className="p-6">
              {/* En-tête du profil */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    {tuteur.avatar ? (
                      <img
                        src={tuteur.avatar}
                        alt={`${tuteur.prenom} ${tuteur.nom}`}
                        className="h-12 w-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="h-12 w-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                        <span className="text-white font-semibold">
                          {obtenirInitiales(tuteur.prenom, tuteur.nom)}
                        </span>
                      </div>
                    )}
                    {tuteur.disponible && (
                      <div className="absolute bottom-0 right-0 h-3 w-3 bg-green-500 rounded-full border-2 border-white"></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <h3 className="font-semibold text-gray-900 truncate" title={`${tuteur.prenom} ${tuteur.nom}`}>
                        {tuteur.prenom} {tuteur.nom}
                      </h3>
                      {tuteur.verifie && (
                        <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-xs">✓</span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center space-x-1 mt-1 flex-wrap">
                      <div className="flex items-center flex-shrink-0">
                        {Array.from({ length: 5 }, (_, i) => (
                          <Star
                            key={i}
                            size={14}
                            className={i < Math.floor(tuteur.evaluationMoyenne) 
                              ? 'text-yellow-400 fill-current' 
                              : 'text-gray-300'
                            }
                          />
                        ))}
                      </div>
                      <span className="text-xs sm:text-sm text-gray-600 truncate">
                        {tuteur.evaluationMoyenne} ({tuteur.nombreEvaluations})
                      </span>
                    </div>
                  </div>
                </div>
                
                <button
                  onClick={() => basculerFavori(tuteur.id)}
                  className={`p-2 rounded-full transition-colors ${
                    tuteursFavoris.includes(tuteur.id)
                      ? 'text-red-500 bg-red-50'
                      : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                  }`}
                >
                  <Heart size={18} fill={tuteursFavoris.includes(tuteur.id) ? 'currentColor' : 'none'} />
                </button>
              </div>

              {/* Spécialités */}
              <div className="mb-4">
                <div className="flex flex-wrap gap-2">
                  {tuteur.specialites.map((specialite, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full break-words max-w-full"
                      title={specialite}
                    >
                      <span className="truncate block">{specialite}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Présentation */}
              <p className="text-xs sm:text-sm text-gray-600 mb-4 line-clamp-2 break-words">
                {tuteur.presentation}
              </p>

              {/* Informations détaillées */}
              <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between text-xs sm:text-sm min-w-0">
                  <div className="flex items-center space-x-1 text-gray-600 flex-shrink-0">
                    <DollarSign size={14} />
                    <span>Tarif</span>
                  </div>
                  <span className="font-semibold text-blue-600 truncate ml-2" title={formaterTarif(tuteur.tarifHoraire)}>
                    {formaterTarif(tuteur.tarifHoraire)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-sm min-w-0">
                  <div className="flex items-center space-x-1 text-gray-600 flex-shrink-0">
                    <Users size={14} />
                    <span>Sessions</span>
                  </div>
                  <span className="text-gray-900 truncate ml-2">{tuteur.nombreSessionsTotal}</span>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-sm min-w-0">
                  <div className="flex items-center space-x-1 text-gray-600 flex-shrink-0">
                    <MapPin size={14} />
                    <span>Localisation</span>
                  </div>
                  <span className="text-gray-900 truncate ml-2" title={tuteur.localisation}>{tuteur.localisation}</span>
                </div>

                {tuteur.prochainCreneau && (
                  <div className="flex items-center justify-between text-xs sm:text-sm min-w-0">
                    <div className="flex items-center space-x-1 text-gray-600 flex-shrink-0">
                      <Clock size={14} />
                      <span>Prochain créneau</span>
                    </div>
                    <span className="text-green-600 font-medium truncate ml-2">
                      {tuteur.prochainCreneau
                        ? format(tuteur.prochainCreneau instanceof Date 
                            ? tuteur.prochainCreneau 
                            : new Date(tuteur.prochainCreneau), 'dd/MM/yyyy', { locale: fr })
                        : ''}
                    </span>
                  </div>
                )}
              </div>

              {/* Niveaux acceptés */}
              <div className="mb-4">
                <p className="text-xs text-gray-500 mb-1">Niveaux acceptés:</p>
                <div className="flex flex-wrap gap-1">
                  {tuteur.niveauxAcceptes.map((niveau, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                    >
                      {niveau}
                    </span>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-2">
                <button 
                  onClick={() => {
                    // Stocker l'ID du tuteur dans sessionStorage pour le passer à la page de réservation
                    sessionStorage.setItem('tuteurIdReservation', tuteur.id);
                    if (onNavigation) {
                      onNavigation('reservations');
                    } else {
                      window.dispatchEvent(new CustomEvent('navigation', { detail: { onglet: 'reservations' } }));
                    }
                  }}
                  className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
                  title="Réserver une session avec ce tuteur"
                >
                  <Video size={16} />
                  <span>Réserver</span>
                </button>
                <button 
                  onClick={() => {
                    const preparerDonneesConversation = (userId: string, nom?: string | null, avatar?: string | null) => {
                      if (!userId) {
                        return false;
                      }
                      const nomComplet = (nom && nom.trim().length > 0)
                        ? nom.trim()
                        : `${tuteur.prenom || ''} ${tuteur.nom || ''}`.trim() || tuteur.nom || tuteur.prenom || 'Tuteur';
                      
                      sessionStorage.setItem('openConversationWith', JSON.stringify({
                        id: userId.toString(),
                        nom: nomComplet,
                        role: 'tuteur',
                        avatar: avatar || tuteur.avatar || null,
                      }));
                      return true;
                    };

                    const naviguerVersMessagerie = () => {
                      if (onNavigation) {
                        onNavigation('messages');
                      } else {
                        window.dispatchEvent(new CustomEvent('navigation', { detail: { onglet: 'messages' } }));
                      }
                    };

                    // Pour les messages, on utilise l'ID utilisateur du tuteur
                    if (tuteur.userId) {
                      if (preparerDonneesConversation(tuteur.userId, `${tuteur.prenom || ''} ${tuteur.nom || ''}`, tuteur.avatar)) {
                        naviguerVersMessagerie();
                      } else {
                        alert('Impossible de contacter ce tuteur pour le moment.');
                      }
                    } else {
                      // Si on n'a pas l'user_id, on le récupère d'abord
                      tuteursAPI.get(tuteur.id).then((response: any) => {
                        const user = response.tuteur?.user;
                        if (user?.id) {
                          const nomComplet = `${user.prenom || ''} ${user.nom || ''}`.trim() || user.nom || user.prenom || 'Tuteur';
                          if (preparerDonneesConversation(user.id.toString(), nomComplet, user.avatar_url)) {
                            naviguerVersMessagerie();
                          } else {
                            alert('Impossible de préparer la conversation avec ce tuteur.');
                          }
                        } else {
                          alert('Impossible de récupérer les informations du tuteur');
                        }
                      }).catch(() => {
                        alert('Erreur lors de la récupération des informations');
                      });
                    }
                  }}
                  className="flex items-center justify-center px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-blue-50 hover:border-blue-300 active:scale-95 transition-all duration-200 shadow-sm hover:shadow-md"
                  title="Envoyer un message à ce tuteur"
                >
                  <MessageSquare size={16} />
                </button>
                <button 
                  onClick={async () => {
                    try {
                      setErreur(null);
                      // Convertir l'ID en nombre si c'est une chaîne de chiffres
                      const tuteurId = typeof tuteur.id === 'string' && /^\d+$/.test(tuteur.id) 
                        ? parseInt(tuteur.id, 10) 
                        : tuteur.id;
                      
                      console.log('Chargement du profil du tuteur ID:', tuteurId);
                      
                      // Charger le profil détaillé du tuteur via l'API
                      const response = await tuteursAPI.get(tuteurId) as any;
                      
                      console.log('Réponse API profil tuteur:', response);
                      
                      // Vérifier la structure de la réponse
                      if (response && response.success && response.tuteur) {
                        setTuteurProfil(response.tuteur);
                        setModalProfil(true);
                      } else if (response && response.tuteur) {
                        // Si la réponse n'a pas de success mais a tuteur
                        setTuteurProfil(response.tuteur);
                        setModalProfil(true);
                      } else {
                        console.error('Structure de réponse inattendue:', response);
                        setErreur('Impossible de charger le profil du tuteur. Structure de réponse invalide.');
                        setTimeout(() => setErreur(null), 5000);
                      }
                    } catch (error: any) {
                      console.error('Erreur lors du chargement du profil:', error);
                      console.error('Détails de l\'erreur:', {
                        message: error?.message,
                        response: error?.response,
                        data: error?.response?.data
                      });
                      
                      let messageErreur = 'Erreur lors du chargement du profil du tuteur';
                      
                      if (error?.response?.data?.message) {
                        messageErreur = error.response.data.message;
                      } else if (error?.message) {
                        messageErreur = error.message;
                      } else if (error?.response?.status === 404) {
                        messageErreur = 'Profil du tuteur introuvable';
                      } else if (error?.response?.status === 403) {
                        messageErreur = 'Accès non autorisé au profil du tuteur';
                      } else if (error?.response?.status === 500) {
                        messageErreur = 'Erreur serveur lors du chargement du profil';
                      }
                      
                      setErreur(messageErreur);
                      // Afficher l'erreur pendant quelques secondes
                      setTimeout(() => setErreur(null), 5000);
                    }
                  }}
                  className="flex items-center justify-center px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 hover:border-gray-400 active:scale-95 transition-all duration-200 shadow-sm hover:shadow-md"
                  title="Voir le profil détaillé de ce tuteur"
                >
                  <User size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Message si aucun tuteur trouvé */}
      {tuteursAffiches.length === 0 && (
        <div className="text-center py-12">
          <Search size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun tuteur trouvé</h3>
          <p className="text-gray-500 mb-4">
            Essayez de modifier vos critères de recherche ou vos filtres.
          </p>
          <button
            onClick={reinitialiserFiltres}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Réinitialiser les filtres
          </button>
        </div>
      )}

      {/* Modal de profil détaillé */}
      {modalProfil && tuteurProfil && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-900">
                Profil du Tuteur
              </h3>
              <button
                onClick={() => {
                  setModalProfil(false);
                  setTuteurProfil(null);
                }}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="space-y-6">
              {/* En-tête du profil */}
              <div className="flex items-center space-x-4 pb-4 border-b">
                <div className="h-16 w-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-xl font-semibold">
                    {obtenirInitiales(tuteurProfil.user?.prenom || '', tuteurProfil.user?.nom || '')}
                  </span>
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-gray-900">
                    {tuteurProfil.user?.prenom} {tuteurProfil.user?.nom}
                  </h4>
                  {tuteurProfil.verifie && (
                    <span className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                      ✓ Vérifié
                    </span>
                  )}
                </div>
              </div>

              {/* Note et évaluations */}
              <div className="flex items-center space-x-4">
                <div className="flex items-center">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      size={20}
                      className={i < Math.floor(parseFloat(tuteurProfil.evaluation_moyenne || 0) / 2) 
                        ? 'text-yellow-400 fill-current' 
                        : 'text-gray-300'
                      }
                    />
                  ))}
                </div>
                <span className="text-sm text-gray-600">
                  {parseFloat(tuteurProfil.evaluation_moyenne || 0).toFixed(1)}/10 ({tuteurProfil.nombre_evaluations || 0} évaluations)
                </span>
              </div>

              {/* Présentation */}
              {tuteurProfil.presentation && (
                <div>
                  <h5 className="text-sm font-medium text-gray-700 mb-2">Présentation</h5>
                  <p className="text-sm text-gray-600">{tuteurProfil.presentation}</p>
                </div>
              )}

              {/* Expérience */}
              {tuteurProfil.experience && (
                <div>
                  <h5 className="text-sm font-medium text-gray-700 mb-2">Expérience</h5>
                  <p className="text-sm text-gray-600">{tuteurProfil.experience}</p>
                </div>
              )}

              {/* Tarifs */}
              <div>
                <h5 className="text-sm font-medium text-gray-700 mb-2">Tarifs</h5>
                <p className="text-sm text-gray-900 font-semibold">
                  {tuteurProfil.tarif_horaire_min || 0} - {tuteurProfil.tarif_horaire_max || tuteurProfil.tarif_horaire_min || 0} CFA/heure
                </p>
              </div>

              {/* Spécialités */}
              {tuteurProfil.specialites && Array.isArray(tuteurProfil.specialites) && tuteurProfil.specialites.length > 0 && (
                <div>
                  <h5 className="text-sm font-medium text-gray-700 mb-2">Spécialités</h5>
                  <div className="flex flex-wrap gap-2">
                    {tuteurProfil.specialites.map((spec: any, index: number) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                      >
                        {spec?.nom || spec?.matiere?.nom || spec}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Niveaux acceptés */}
              {tuteurProfil.niveaux_acceptes && Array.isArray(tuteurProfil.niveaux_acceptes) && tuteurProfil.niveaux_acceptes.length > 0 && (
                <div>
                  <h5 className="text-sm font-medium text-gray-700 mb-2">Niveaux acceptés</h5>
                  <div className="flex flex-wrap gap-2">
                    {tuteurProfil.niveaux_acceptes.map((niveau: any, index: number) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded"
                      >
                        {typeof niveau === 'string' ? niveau : niveau?.nom || niveau}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Langues */}
              {tuteurProfil.langues_enseignees && Array.isArray(tuteurProfil.langues_enseignees) && tuteurProfil.langues_enseignees.length > 0 && (
                <div>
                  <h5 className="text-sm font-medium text-gray-700 mb-2">Langues</h5>
                  <p className="text-sm text-gray-600">
                    {tuteurProfil.langues_enseignees.map((l: any) => typeof l === 'string' ? l : l?.nom || l).join(', ')}
                  </p>
                </div>
              )}

              {/* Localisation */}
              {tuteurProfil.user?.ville && (
                <div>
                  <h5 className="text-sm font-medium text-gray-700 mb-2">Localisation</h5>
                  <p className="text-sm text-gray-600">{tuteurProfil.user.ville}</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex space-x-3 pt-4 border-t">
                <button
                  onClick={() => {
                    setModalProfil(false);
                    if (onNavigation) {
                      onNavigation('reservations', { tuteurId: tuteurProfil.id });
                    }
                  }}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Réserver une Session
                </button>
                <button
                  onClick={() => {
                    setModalProfil(false);
                    if (onNavigation && tuteurProfil.user?.id) {
                      sessionStorage.setItem('openConversationWith', tuteurProfil.user.id.toString());
                      onNavigation('messages');
                    }
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Envoyer un Message
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RechercheTuteurs;