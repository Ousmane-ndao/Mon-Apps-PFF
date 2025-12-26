import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Plus, Filter, Search, MapPin, Video, Users, Eye, Loader2 } from 'lucide-react';
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, addWeeks, subWeeks } from 'date-fns';
import { fr } from 'date-fns/locale';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import { sessionsAPI, reservationsAPI } from '../../lib/api';

interface SessionCours {
  id: string;
  titre: string;
  tuteur: string;
  eleve: string;
  matiere: string;
  dateHeure: Date;
  duree: number;
  statut: 'programmee' | 'en_cours' | 'terminee' | 'annulee';
  prix: number;
  lienVideo?: string;
}

interface ModulePlanificationProps {
  onNavigation?: (onglet: string) => void;
}

const ModulePlanification: React.FC<ModulePlanificationProps> = ({ onNavigation }) => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [dateActuelle, setDateActuelle] = useState(new Date());
  const [vueCalendrier, setVueCalendrier] = useState<'semaine' | 'mois'>('semaine');
  const [filtreStatut, setFiltreStatut] = useState<string>('tous');
  const [recherche, setRecherche] = useState('');
  const [modalNouvelleSession, setModalNouvelleSession] = useState(false);
  const [sessions, setSessions] = useState<SessionCours[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [sessionSelectionnee, setSessionSelectionnee] = useState<SessionCours | null>(null);
  const [modalDetails, setModalDetails] = useState(false);

  const naviguerVers = (onglet: string) => {
    if (onNavigation) {
      onNavigation(onglet);
    } else {
      window.dispatchEvent(new CustomEvent('navigation', { detail: { onglet } }));
    }
  };

  useEffect(() => {
    chargerSessions();
  }, [dateActuelle]);

  const chargerSessions = async () => {
    try {
      setChargement(true);
      setErreur(null);

      // Charger les sessions depuis l'API
      const [sessionsResponse, reservationsResponse] = await Promise.all([
        sessionsAPI.list(),
        utilisateurConnecte?.role === 'eleve' ? reservationsAPI.list({}) : Promise.resolve({ reservations: [] })
      ]);

      const sessionsRecues = sessionsResponse.sessions?.data || sessionsResponse.sessions || [];
      const reservationsRecues = utilisateurConnecte?.role === 'eleve' 
        ? (reservationsResponse.reservations?.data || reservationsResponse.reservations || [])
        : [];

      // Convertir les sessions en format standard
      const sessionsAdaptees: SessionCours[] = sessionsRecues.map((s: any) => ({
        id: s.id.toString(),
        titre: s.titre || s.cours?.titre || 'Session',
        tuteur: s.tuteur?.user ? `${s.tuteur.user.prenom} ${s.tuteur.user.nom}` : 'Tuteur',
        eleve: s.eleve?.user ? `${s.eleve.user.prenom} ${s.eleve.user.nom}` : 'Élève',
        matiere: s.cours?.matiere?.nom || 'Matière',
        dateHeure: new Date(s.date_heure_debut),
        duree: s.duree_minutes || 60,
        statut: s.statut || 'programmee',
        prix: s.prix || 0,
        lienVideo: s.lien_videoconference,
      }));

      // Convertir les réservations en format Session pour les élèves
      const reservationsAdaptees: SessionCours[] = reservationsRecues
        .filter((r: any) => r.statut !== 'annulee' && r.statut !== 'terminee')
        .map((r: any) => ({
          id: `reservation-${r.id}`,
          titre: r.cours?.titre || 'Réservation',
          tuteur: r.tuteur?.user ? `${r.tuteur.user.prenom} ${r.tuteur.user.nom}` : 'Tuteur',
          eleve: r.eleve?.user ? `${r.eleve.user.prenom} ${r.eleve.user.nom}` : 'Élève',
          matiere: r.cours?.matiere?.nom || 'Matière',
          dateHeure: new Date(r.date_heure_souhaitee),
          duree: r.duree_minutes || 60,
          statut: r.statut === 'en_attente' ? 'en_attente' as any : (r.statut === 'confirmee' ? 'programmee' : r.statut),
          prix: r.prix || 0,
          lienVideo: undefined,
        }));

      // Éviter les doublons (les réservations confirmées créent des sessions)
      const sessionsUnique = new Map();
      [...sessionsAdaptees, ...reservationsAdaptees].forEach(session => {
        const key = `${session.dateHeure.getTime()}-${session.titre}`;
        if (!sessionsUnique.has(key)) {
          sessionsUnique.set(key, session);
        }
      });

      setSessions(Array.from(sessionsUnique.values()));
    } catch (error: any) {
      console.error('Erreur lors du chargement des sessions:', error);
      setErreur(error.message || 'Erreur lors du chargement des sessions');
    } finally {
      setChargement(false);
    }
  };

  const [nouvelleSession, setNouvelleSession] = useState({
    titre: '',
    eleve: '',
    matiere: '',
    date: '',
    heure: '',
    duree: 60,
    prix: 0
  });

  const joursDebutSemaine = startOfWeek(dateActuelle, { weekStartsOn: 1 });
  const joursFinSemaine = endOfWeek(dateActuelle, { weekStartsOn: 1 });
  const joursSemaine = eachDayOfInterval({ start: joursDebutSemaine, end: joursFinSemaine });

  const obtenirSessionsJour = (jour: Date) => {
    return sessions.filter(session => isSameDay(session.dateHeure, jour));
  };

  const obtenirCouleurStatut = (statut: string) => {
    switch (statut) {
      case 'programmee': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'en_attente': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'en_cours': return 'bg-green-100 text-green-800 border-green-200';
      case 'terminee': return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'annulee': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const rejoindreSession = (session: SessionCours) => {
    if (session.lienVideo) {
      window.open(session.lienVideo, '_blank');
    } else {
      // Utiliser l'API pour rejoindre et obtenir le lien
      if (!session.id.startsWith('reservation-')) {
        sessionsAPI.join(session.id).then((response: any) => {
          if (response.lien_videoconference) {
            window.open(response.lien_videoconference, '_blank');
          }
        }).catch((error) => {
          console.error('Erreur lors de la récupération du lien:', error);
          setErreur('Impossible de rejoindre la session');
        });
      }
    }
  };

  const voirDetails = (session: SessionCours) => {
    setSessionSelectionnee(session);
    setModalDetails(true);
  };

  const modifierSession = (session: SessionCours) => {
    // Naviguer vers la page "Toutes les Sessions" où on peut modifier
    // Vous pouvez aussi utiliser sessionStorage pour passer l'ID
    if (session.id && !session.id.startsWith('reservation-')) {
      sessionStorage.setItem('sessionAModifier', session.id);
    }
    naviguerVers('toutes-sessions');
  };

  const gererCreationSession = async () => {
    if (!nouvelleSession.titre || !nouvelleSession.date || !nouvelleSession.heure) {
      setErreur('Veuillez remplir tous les champs obligatoires');
      return;
    }

    try {
      const dateHeureDebut = new Date(`${nouvelleSession.date}T${nouvelleSession.heure}`);
      const dateHeureFin = new Date(dateHeureDebut);
      dateHeureFin.setMinutes(dateHeureFin.getMinutes() + nouvelleSession.duree);

      // Appel API pour créer la session (uniquement pour les tuteurs)
      if (utilisateurConnecte?.role === 'tuteur') {
        // Note: L'API nécessite eleve_id et cours_id, ce formulaire est simplifié
        // Pour une version complète, il faudrait charger les élèves et cours
        setErreur('La création de session nécessite un élève et un cours. Utilisez "Mes Cours" pour créer une session complète.');
        setModalNouvelleSession(false);
        naviguerVers('mes-cours');
        return;
      }

      // Recharger les sessions après création
      await chargerSessions();
      setModalNouvelleSession(false);
      setNouvelleSession({
        titre: '',
        eleve: '',
        matiere: '',
        date: '',
        heure: '',
        duree: 60,
        prix: 0
      });
    } catch (error: any) {
      console.error('Erreur lors de la création de la session:', error);
      setErreur(error.message || 'Erreur lors de la création de la session');
    }
  };

  const sessionsFiltrees = sessions.filter(session => {
    const correspondRecherche = !recherche || session.titre.toLowerCase().includes(recherche.toLowerCase()) ||
                               session.eleve.toLowerCase().includes(recherche.toLowerCase()) ||
                               session.tuteur.toLowerCase().includes(recherche.toLowerCase()) ||
                               session.matiere.toLowerCase().includes(recherche.toLowerCase());
    
    const correspondStatut = filtreStatut === 'tous' || session.statut === filtreStatut;
    
    return correspondRecherche && correspondStatut;
  });

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center">
              <Calendar className="mr-3 text-blue-600" size={28} />
              Planning des Sessions
            </h2>
            <p className="text-gray-600 mt-1">
              Gérez vos sessions de cours et votre emploi du temps
            </p>
          </div>
          
          <div className="flex items-center space-x-3">
            {utilisateurConnecte?.role === 'tuteur' && (
              <button
                onClick={() => naviguerVers('mes-cours')}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
                title="Créer une nouvelle session depuis Mes Cours"
              >
                <Plus size={20} />
                <span>Nouvelle Session</span>
              </button>
            )}
            {utilisateurConnecte?.role === 'eleve' && (
              <button
                onClick={() => naviguerVers('reservations')}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
              >
                <Plus size={20} />
                <span>Réserver une Session</span>
              </button>
            )}
            <button
              onClick={() => naviguerVers('toutes-sessions')}
              className="flex items-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <Eye size={20} />
              <span>Voir Toutes</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-4">
          {/* Recherche */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Rechercher une session..."
              />
            </div>
          </div>

          {/* Filtre par statut */}
          <div className="flex items-center space-x-2">
            <Filter className="text-gray-400" size={20} />
            <select
              value={filtreStatut}
              onChange={(e) => {
                setFiltreStatut(e.target.value);
              }}
              className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="tous">Tous les statuts</option>
              <option value="programmee">Programmées</option>
              <option value="en_attente">En attente</option>
              <option value="en_cours">En cours</option>
              <option value="terminee">Terminées</option>
              <option value="annulee">Annulées</option>
            </select>
          </div>

          {/* Sélecteur de vue */}
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setVueCalendrier('semaine')}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                vueCalendrier === 'semaine' 
                  ? 'bg-white text-blue-600 shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Semaine
            </button>
            <button
              onClick={() => setVueCalendrier('mois')}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                vueCalendrier === 'mois' 
                  ? 'bg-white text-blue-600 shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Mois
            </button>
          </div>
        </div>
      </div>

      {/* Navigation du calendrier */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => {
              setDateActuelle(subWeeks(dateActuelle, 1));
              chargerSessions();
            }}
            className="px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-blue-50 hover:border-blue-300 border border-gray-300 rounded-lg transition-all duration-200 active:scale-95 shadow-sm hover:shadow-md flex items-center space-x-1"
            title="Semaine précédente"
            aria-label="Semaine précédente"
          >
            <span className="text-lg font-semibold">←</span>
            <span className="text-sm">Précédent</span>
          </button>
          
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-900">
              {format(joursDebutSemaine, 'd MMMM', { locale: fr })} - {format(joursFinSemaine, 'd MMMM yyyy', { locale: fr })}
            </h3>
            <button
              onClick={() => {
                setDateActuelle(new Date());
                chargerSessions();
              }}
              className="text-sm text-blue-600 hover:text-blue-700 hover:underline mt-1"
            >
              Aujourd'hui
            </button>
          </div>
          
          <button
            onClick={() => {
              setDateActuelle(addWeeks(dateActuelle, 1));
              chargerSessions();
            }}
            className="px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-blue-50 hover:border-blue-300 border border-gray-300 rounded-lg transition-all duration-200 active:scale-95 shadow-sm hover:shadow-md flex items-center space-x-1"
            title="Semaine suivante"
            aria-label="Semaine suivante"
          >
            <span className="text-sm">Suivant</span>
            <span className="text-lg font-semibold">→</span>
          </button>
        </div>

        {/* Vue semaine */}
        {vueCalendrier === 'semaine' && (
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <div className="grid grid-cols-7 gap-2 sm:gap-3 lg:gap-4 min-w-[700px] sm:min-w-0">
              {joursSemaine.map((jour, index) => (
                <div key={index} className="min-w-0 flex flex-col min-h-[200px]">
                  <div className="text-center mb-2 sm:mb-3 flex-shrink-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">
                      {format(jour, 'EEE', { locale: fr })}
                    </p>
                    <p className="text-base sm:text-lg font-semibold text-gray-900">
                      {format(jour, 'd')}
                    </p>
                  </div>
                  
                  <div className="flex-1 space-y-2 min-h-0 overflow-y-auto">
                    {obtenirSessionsJour(jour).map((session) => (
                      <div
                        key={session.id}
                        onClick={() => voirDetails(session)}
                        className={`p-2 sm:p-3 rounded-lg border cursor-pointer hover:shadow-md transition-shadow break-words overflow-hidden ${obtenirCouleurStatut(session.statut)}`}
                      >
                        <p className="font-medium text-xs sm:text-sm truncate" title={session.titre}>{session.titre}</p>
                        <p className="text-[10px] sm:text-xs opacity-75 truncate">
                          {format(session.dateHeure, 'HH:mm')} - {session.duree}min
                        </p>
                        <p className="text-[10px] sm:text-xs opacity-75 truncate" title={session.matiere}>{session.matiere}</p>
                        {session.lienVideo && (
                          <div className="flex items-center mt-1">
                            <Video size={10} className="mr-1 flex-shrink-0" />
                            <span className="text-[10px] sm:text-xs">Vidéo</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Message d'erreur */}
      {erreur && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {erreur}
          <button onClick={() => setErreur(null)} className="ml-2 text-red-600 hover:text-red-800">×</button>
        </div>
      )}

      {/* État de chargement */}
      {chargement ? (
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center space-x-3">
            <Loader2 className="animate-spin text-blue-600" size={32} />
            <span className="text-gray-600">Chargement du planning...</span>
          </div>
        </div>
      ) : (
        /* Liste des sessions */
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Sessions à Venir ({sessionsFiltrees.length})
          </h3>
          
          <div className="space-y-4">
            {sessionsFiltrees.length === 0 ? (
              <div className="text-center py-12">
                <Calendar size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 text-lg">Aucune session trouvée</p>
                <p className="text-gray-400 text-sm mt-2">
                  {utilisateurConnecte?.role === 'eleve' 
                    ? 'Réservez votre première session !' 
                    : 'Créez votre première session'}
                </p>
              </div>
            ) : (
              sessionsFiltrees.map((session) => (
                <div key={session.id} className="border border-gray-200 rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => voirDetails(session)}>
              <div className="flex items-start sm:items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-3 mb-2 gap-2">
                    <h4 className="font-semibold text-gray-900 truncate flex-1 min-w-0" title={session.titre}>{session.titre}</h4>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 self-start ${obtenirCouleurStatut(session.statut)}`}>
                      {session.statut}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-sm text-gray-600">
                    <div className="flex items-center min-w-0">
                      <Users size={16} className="mr-2 flex-shrink-0" />
                      <span className="truncate" title={utilisateurConnecte?.role === 'tuteur' ? session.eleve : session.tuteur}>
                        {utilisateurConnecte?.role === 'tuteur' ? session.eleve : session.tuteur}
                      </span>
                    </div>
                    <div className="flex items-center min-w-0">
                      <Clock size={16} className="mr-2 flex-shrink-0" />
                      <span className="truncate">{format(session.dateHeure, 'dd/MM/yyyy HH:mm')}</span>
                    </div>
                    <div className="flex items-center min-w-0">
                      <MapPin size={16} className="mr-2 flex-shrink-0" />
                      <span className="truncate" title={session.matiere}>{session.matiere}</span>
                    </div>
                    <div className="flex items-center min-w-0">
                      <span className="font-medium truncate">{session.prix.toLocaleString()} CFA</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  {session.lienVideo && (session.statut === 'programmee' || session.statut === 'en_cours') && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        rejoindreSession(session);
                      }}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors active:scale-95"
                      title="Rejoindre la session"
                    >
                      <Video size={20} />
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      voirDetails(session);
                    }}
                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors active:scale-95"
                    title="Voir les détails"
                  >
                    <Eye size={20} />
                  </button>
                  {utilisateurConnecte?.role === 'tuteur' && session.statut === 'programmee' && !session.id.startsWith('reservation-') && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        modifierSession(session);
                      }}
                      className="px-4 py-2 text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
                    >
                      Modifier
                    </button>
                  )}
                </div>
              </div>
            </div>
          )))}
          </div>
        </div>
      )}

      {/* Modal détails session */}
      {modalDetails && sessionSelectionnee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Détails de la Session
              </h3>
              <button
                onClick={() => {
                  setModalDetails(false);
                  setSessionSelectionnee(null);
                }}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-gray-900 text-lg mb-2">{sessionSelectionnee.titre}</h4>
                <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${obtenirCouleurStatut(sessionSelectionnee.statut)}`}>
                  {sessionSelectionnee.statut.replace('_', ' ')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-sm">
                <div>
                  <p className="text-gray-600">Tuteur</p>
                  <p className="font-medium text-gray-900">{sessionSelectionnee.tuteur}</p>
                </div>
                <div>
                  <p className="text-gray-600">Élève</p>
                  <p className="font-medium text-gray-900">{sessionSelectionnee.eleve}</p>
                </div>
                <div>
                  <p className="text-gray-600">Matière</p>
                  <p className="font-medium text-gray-900">{sessionSelectionnee.matiere}</p>
                </div>
                <div>
                  <p className="text-gray-600">Prix</p>
                  <p className="font-medium text-gray-900">{sessionSelectionnee.prix.toLocaleString()} CFA</p>
                </div>
                <div>
                  <p className="text-gray-600">Date et Heure</p>
                  <p className="font-medium text-gray-900">
                    {format(sessionSelectionnee.dateHeure, 'dd/MM/yyyy HH:mm', { locale: fr })}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600">Durée</p>
                  <p className="font-medium text-gray-900">{sessionSelectionnee.duree} minutes</p>
                </div>
              </div>

              {(sessionSelectionnee.lienVideo && (sessionSelectionnee.statut === 'programmee' || sessionSelectionnee.statut === 'en_cours')) && (
                <div className="pt-4 border-t">
                  <button
                    onClick={() => {
                      rejoindreSession(sessionSelectionnee);
                      setModalDetails(false);
                    }}
                    className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
                  >
                    <Video size={20} />
                    <span>Rejoindre la Session</span>
                  </button>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button
                  onClick={() => {
                    setModalDetails(false);
                    setSessionSelectionnee(null);
                  }}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 active:scale-98 transition-all duration-200"
                >
                  Fermer
                </button>
                {utilisateurConnecte?.role === 'tuteur' && sessionSelectionnee.statut === 'programmee' && !sessionSelectionnee.id.startsWith('reservation-') && (
                  <button
                    onClick={() => {
                      modifierSession(sessionSelectionnee);
                      setModalDetails(false);
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
                  >
                    Modifier
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal nouvelle session */}
      {modalNouvelleSession && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Programmer une Nouvelle Session
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Titre de la session
                </label>
                <input
                  type="text"
                  value={nouvelleSession.titre}
                  onChange={(e) => setNouvelleSession({...nouvelleSession, titre: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: Algèbre linéaire"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {utilisateurConnecte?.role === 'tuteur' ? 'Élève' : 'Tuteur'}
                </label>
                <input
                  type="text"
                  value={nouvelleSession.eleve}
                  onChange={(e) => setNouvelleSession({...nouvelleSession, eleve: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Nom de l'élève"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Matière
                </label>
                <select
                  value={nouvelleSession.matiere}
                  onChange={(e) => setNouvelleSession({...nouvelleSession, matiere: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Sélectionner une matière</option>
                  <option value="Mathématiques">Mathématiques</option>
                  <option value="Physique">Physique</option>
                  <option value="Chimie">Chimie</option>
                  <option value="Français">Français</option>
                  <option value="Anglais">Anglais</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={nouvelleSession.date}
                    onChange={(e) => setNouvelleSession({...nouvelleSession, date: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Heure
                  </label>
                  <input
                    type="time"
                    value={nouvelleSession.heure}
                    onChange={(e) => setNouvelleSession({...nouvelleSession, heure: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Durée (minutes)
                  </label>
                  <select
                    value={nouvelleSession.duree}
                    onChange={(e) => setNouvelleSession({...nouvelleSession, duree: parseInt(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value={60}>60 minutes</option>
                    <option value={90}>90 minutes</option>
                    <option value={120}>120 minutes</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Prix (CFA)
                  </label>
                  <input
                    type="number"
                    value={nouvelleSession.prix}
                    onChange={(e) => setNouvelleSession({...nouvelleSession, prix: parseInt(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="5000"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setModalNouvelleSession(false)}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={gererCreationSession}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
              >
                Programmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModulePlanification;