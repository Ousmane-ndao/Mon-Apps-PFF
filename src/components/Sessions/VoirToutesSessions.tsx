import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Users, MapPin, Video, Filter, Search, Eye, Edit, Trash2, Star, Loader2, Check } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import { sessionsAPI, reservationsAPI } from '../../lib/api';

interface Session {
  id: string;
  titre: string;
  tuteur: string;
  eleve: string;
  matiere: string;
  dateHeure: Date;
  duree: number;
  statut: 'programmee' | 'en_cours' | 'terminee' | 'annulee' | 'en_attente';
  prix: number;
  lienVideo?: string;
  evaluation?: number;
  notes?: string;
  type?: 'session' | 'reservation'; // Pour distinguer les réservations
  reservationId?: string; // ID de la réservation si c'est une réservation
}

const VoirToutesSessions: React.FC = () => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [recherche, setRecherche] = useState('');
  const [filtreStatut, setFiltreStatut] = useState('tous');
  const [filtreMatiere, setFiltreMatiere] = useState('tous');
  const [triPar, setTriPar] = useState('date');
  const [sessionSelectionnee, setSessionSelectionnee] = useState<Session | null>(null);
  const [modalDetails, setModalDetails] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    chargerSessions();
  }, [filtreStatut, filtreMatiere, recherche]);

  const chargerSessions = async () => {
    try {
      setChargement(true);
      setErreur(null);

      const params: any = {};
      if (filtreStatut !== 'tous') {
        params.statut = filtreStatut;
      }
      if (recherche) {
        params.recherche = recherche;
      }

      // Charger les sessions ET les réservations (pour les élèves et les tuteurs)
      const [sessionsResponse, reservationsResponse] = await Promise.all([
        sessionsAPI.list(params),
        (utilisateurConnecte?.role === 'eleve' || utilisateurConnecte?.role === 'tuteur')
          ? reservationsAPI.list({})
          : Promise.resolve({ reservations: [] })
      ]) as any[];

      const sessionsRecues = sessionsResponse.sessions?.data || sessionsResponse.sessions || [];
      const reservationsRecues = (utilisateurConnecte?.role === 'eleve' || utilisateurConnecte?.role === 'tuteur')
        ? (reservationsResponse.reservations?.data || reservationsResponse.reservations || [])
        : [];

      // Convertir les sessions en format standard
      const sessionsAdaptees: Session[] = sessionsRecues.map((s: any) => ({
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
        evaluation: s.evaluation?.note_globale,
        notes: s.notes || s.description,
        type: 'session' // Pour distinguer des réservations
      }));

      // Convertir les réservations en format Session pour les afficher aussi
      // Note: Les réservations confirmées créent une session, donc on ne les affiche que si elles sont en attente
      // Les réservations confirmées seront affichées comme sessions normales
      const reservationsAdaptees: Session[] = reservationsRecues
        .filter((r: any) => r.statut === 'en_attente') // Seulement les réservations en attente
        .map((r: any) => ({
          id: `reservation-${r.id}`,
          titre: r.cours?.titre || 'Réservation',
          tuteur: r.tuteur?.user ? `${r.tuteur.user.prenom} ${r.tuteur.user.nom}` : 'Tuteur',
          eleve: r.eleve?.user ? `${r.eleve.user.prenom} ${r.eleve.user.nom}` : 'Élève',
          matiere: r.cours?.matiere?.nom || 'Matière',
          dateHeure: new Date(r.date_heure_souhaitee),
          duree: r.duree_minutes || 60,
          statut: r.statut === 'en_attente' ? 'en_attente' : (r.statut === 'confirmee' ? 'programmee' : r.statut),
          prix: r.prix || 0,
          lienVideo: undefined,
          evaluation: undefined,
          notes: r.notes,
          type: 'reservation', // Pour distinguer des sessions
          reservationId: r.id.toString() // ID de la réservation pour la confirmation/annulation
        }));

      // Combiner sessions et réservations
      const toutesLesDonnees = [...sessionsAdaptees, ...reservationsAdaptees];

      // Filtrer par matière
      let donneesFiltrees = toutesLesDonnees;
      if (filtreMatiere !== 'tous') {
        donneesFiltrees = donneesFiltrees.filter(s =>
          s.matiere.toLowerCase().includes(filtreMatiere.toLowerCase())
        );
      }

      // Filtrer par recherche
      if (recherche) {
        donneesFiltrees = donneesFiltrees.filter(s =>
          s.titre.toLowerCase().includes(recherche.toLowerCase()) ||
          s.tuteur.toLowerCase().includes(recherche.toLowerCase()) ||
          s.matiere.toLowerCase().includes(recherche.toLowerCase())
        );
      }

      // Tri
      const sessionsTrieees = donneesFiltrees.sort((a, b) => {
        switch (triPar) {
          case 'date':
            return b.dateHeure.getTime() - a.dateHeure.getTime();
          case 'prix':
            return b.prix - a.prix;
          case 'matiere':
            return a.matiere.localeCompare(b.matiere);
          case 'statut':
            return a.statut.localeCompare(b.statut);
          default:
            return 0;
        }
      });

      setSessions(sessionsTrieees);

      // Calculer les statistiques
      const stats = {
        total: sessionsTrieees.length,
        programmees: sessionsTrieees.filter(s => s.statut === 'programmee' || s.statut === 'en_attente').length,
        terminees: sessionsTrieees.filter(s => s.statut === 'terminee').length,
        annulees: sessionsTrieees.filter(s => s.statut === 'annulee').length,
        revenusTotal: sessionsTrieees
          .filter(s => s.statut === 'terminee')
          .reduce((acc, s) => acc + s.prix, 0)
      };
    } catch (error: any) {
      console.error('Erreur lors du chargement des sessions:', error);
      setErreur(error.message || 'Erreur lors du chargement des sessions');
    } finally {
      setChargement(false);
    }
  };

  // Extraire les matières uniques des sessions
  const matieres = Array.from(new Set(sessions.map(s => s.matiere))).sort();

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

  const obtenirIconeStatut = (statut: string) => {
    switch (statut) {
      case 'programmee': return <Calendar size={16} className="text-blue-600" />;
      case 'en_attente': return <Clock size={16} className="text-yellow-600" />;
      case 'en_cours': return <Clock size={16} className="text-green-600" />;
      case 'terminee': return <Users size={16} className="text-gray-600" />;
      case 'annulee': return <Trash2 size={16} className="text-red-600" />;
      default: return <Calendar size={16} className="text-gray-600" />;
    }
  };

  // Les filtres sont gérés dans chargerSessions
  const sessionsFiltrees = sessions;

  const ouvrirModalDetails = (session: Session) => {
    setSessionSelectionnee(session);
    setModalDetails(true);
  };

  const statistiques = {
    total: sessions.length,
    programmees: sessions.filter(s => s.statut === 'programmee').length,
    terminees: sessions.filter(s => s.statut === 'terminee').length,
    annulees: sessions.filter(s => s.statut === 'annulee').length,
    revenusTotal: sessions.filter(s => s.statut === 'terminee').reduce((sum, s) => sum + s.prix, 0)
  };

  if (chargement) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-blue-600" size={48} />
        <span className="ml-3 text-gray-600">Chargement des sessions...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {erreur && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {erreur}
        </div>
      )}

      {/* En-tête avec statistiques */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center">
              <Calendar className="mr-3 text-blue-600" size={28} />
              Toutes les Sessions
            </h2>
            <p className="text-gray-600 mt-1">
              Vue d'ensemble de toutes vos sessions de cours
            </p>
          </div>
        </div>

        {/* Statistiques rapides */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-2xl font-bold text-gray-900">{statistiques.total}</p>
            <p className="text-sm text-gray-600">Total</p>
          </div>
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <p className="text-2xl font-bold text-blue-600">{statistiques.programmees}</p>
            <p className="text-sm text-blue-600">Programmées</p>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <p className="text-2xl font-bold text-green-600">{statistiques.terminees}</p>
            <p className="text-sm text-green-600">Terminées</p>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-lg">
            <p className="text-2xl font-bold text-red-600">{statistiques.annulees}</p>
            <p className="text-sm text-red-600">Annulées</p>
          </div>
          <div className="text-center p-4 bg-orange-50 rounded-lg">
            <p className="text-2xl font-bold text-orange-600">{(statistiques.revenusTotal / 1000).toFixed(0)}k</p>
            <p className="text-sm text-orange-600">Revenus CFA</p>
          </div>
        </div>
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Recherche */}
          <div className="lg:col-span-2">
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
          <div>
            <select
              value={filtreStatut}
              onChange={(e) => setFiltreStatut(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="tous">Tous les statuts</option>
              <option value="programmee">Programmées</option>
              <option value="en_attente">En attente</option>
              <option value="en_cours">En cours</option>
              <option value="terminee">Terminées</option>
              <option value="annulee">Annulées</option>
            </select>
          </div>

          {/* Filtre par matière */}
          <div>
            <select
              value={filtreMatiere}
              onChange={(e) => setFiltreMatiere(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="tous">Toutes les matières</option>
              {matieres.map(matiere => (
                <option key={matiere} value={matiere}>{matiere}</option>
              ))}
            </select>
          </div>

          {/* Tri */}
          <div>
            <select
              value={triPar}
              onChange={(e) => setTriPar(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="date">Trier par date</option>
              <option value="prix">Trier par prix</option>
              <option value="matiere">Trier par matière</option>
              <option value="statut">Trier par statut</option>
            </select>
          </div>
        </div>
      </div>

      {/* Liste des sessions */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            Sessions ({sessionsFiltrees.length})
          </h3>
        </div>

        <div className="divide-y divide-gray-200">
          {sessionsFiltrees.map((session) => (
            <div key={session.id} className="p-6 hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    <h4 className="text-lg font-semibold text-gray-900">{session.titre}</h4>
                    <div className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium border ${obtenirCouleurStatut(session.statut)}`}>
                      {obtenirIconeStatut(session.statut)}
                      <span className="ml-1 capitalize">
                        {session.type === 'reservation' && session.statut === 'en_attente' ? 'Réservation en attente' : session.statut.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm text-gray-600 mb-3">
                    <div className="flex items-center">
                      <Users size={16} className="mr-2" />
                      <span>
                        {utilisateurConnecte?.role === 'tuteur'
                          ? `Élève: ${session.eleve}`
                          : `Tuteur: ${session.tuteur}`
                        }
                      </span>
                    </div>
                    <div className="flex items-center">
                      <Clock size={16} className="mr-2" />
                      <span>{format(session.dateHeure, 'dd/MM/yyyy HH:mm', { locale: fr })}</span>
                    </div>
                    <div className="flex items-center">
                      <MapPin size={16} className="mr-2" />
                      <span>{session.matiere} • {session.duree}min</span>
                    </div>
                    <div className="flex items-center">
                      <span className="font-semibold text-blue-600">{session.prix.toLocaleString()} CFA</span>
                    </div>
                  </div>

                  {session.evaluation && (
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="flex items-center">
                        <Star className="text-yellow-400" size={16} fill="currentColor" />
                        <span className="text-sm font-medium ml-1">{session.evaluation}/5</span>
                      </div>
                      {session.notes && (
                        <span className="text-sm text-gray-500">• {session.notes}</span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2 ml-4">
                  {session.lienVideo && (session.statut === 'programmee' || session.statut === 'en_cours') && (
                    <button className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Rejoindre la session">
                      <Video size={20} />
                    </button>
                  )}
                  <button
                    onClick={() => ouvrirModalDetails(session)}
                    className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Voir les détails"
                  >
                    <Eye size={20} />
                  </button>
                  {/* Boutons pour les élèves : Annuler une réservation en attente */}
                  {utilisateurConnecte?.role === 'eleve' && session.type === 'reservation' && session.statut === 'en_attente' && session.reservationId && (
                    <button
                      onClick={async () => {
                        if (window.confirm('Voulez-vous annuler cette réservation ?')) {
                          try {
                            setErreur(null);
                            await reservationsAPI.cancel(session.reservationId!);
                            await chargerSessions();
                          } catch (error: any) {
                            console.error('Erreur annulation:', error);
                            const messageErreur = error?.response?.data?.message
                              || error?.message
                              || 'Erreur lors de l\'annulation';
                            setErreur(messageErreur);
                            setTimeout(() => setErreur(null), 5000);
                          }
                        }
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Annuler la réservation"
                    >
                      <Trash2 size={20} />
                    </button>
                  )}

                  {/* Boutons pour les tuteurs : Confirmer une réservation en attente */}
                  {utilisateurConnecte?.role === 'tuteur' && session.type === 'reservation' && session.statut === 'en_attente' && session.reservationId && (
                    <button
                      onClick={async () => {
                        if (window.confirm('Voulez-vous confirmer cette réservation ? Une session sera automatiquement créée.')) {
                          try {
                            setErreur(null);
                            const response = await reservationsAPI.confirm(session.reservationId!);
                            console.log('Réservation confirmée:', response);
                            await chargerSessions();
                          } catch (error: any) {
                            console.error('Erreur confirmation:', error);
                            const messageErreur = error?.response?.data?.message
                              || error?.message
                              || 'Erreur lors de la confirmation';
                            setErreur(messageErreur);
                            setTimeout(() => setErreur(null), 5000);
                          }
                        }
                      }}
                      className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                      title="Confirmer la réservation"
                    >
                      <Check size={20} />
                    </button>
                  )}

                  {/* Boutons pour les tuteurs : Gérer les sessions programmées */}
                  {utilisateurConnecte?.role === 'tuteur' && session.statut === 'programmee' && session.type !== 'reservation' && (
                    <>
                      <button className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Modifier la session">
                        <Edit size={20} />
                      </button>
                      <button className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Supprimer la session">
                        <Trash2 size={20} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {sessionsFiltrees.length === 0 && (
          <div className="text-center py-12">
            <Calendar size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">Aucune session trouvée</p>
            <p className="text-gray-400 text-sm">Essayez de modifier vos filtres de recherche</p>
          </div>
        )}
      </div>

      {/* Modal détails de session */}
      {modalDetails && sessionSelectionnee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-gray-900">
                Détails de la Session
              </h3>
              <button
                onClick={() => setModalDetails(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                  {sessionSelectionnee.titre}
                </h4>
                <div className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium border ${obtenirCouleurStatut(sessionSelectionnee.statut)}`}>
                  {obtenirIconeStatut(sessionSelectionnee.statut)}
                  <span className="ml-1 capitalize">{sessionSelectionnee.statut.replace('_', ' ')}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h5 className="font-medium text-gray-900 mb-2">Informations générales</h5>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tuteur:</span>
                      <span className="font-medium">{sessionSelectionnee.tuteur}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Élève:</span>
                      <span className="font-medium">{sessionSelectionnee.eleve}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Matière:</span>
                      <span className="font-medium">{sessionSelectionnee.matiere}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Durée:</span>
                      <span className="font-medium">{sessionSelectionnee.duree} minutes</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Prix:</span>
                      <span className="font-medium text-blue-600">{sessionSelectionnee.prix.toLocaleString()} CFA</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h5 className="font-medium text-gray-900 mb-2">Planning</h5>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Date:</span>
                      <span className="font-medium">{format(sessionSelectionnee.dateHeure, 'dd MMMM yyyy', { locale: fr })}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Heure:</span>
                      <span className="font-medium">{format(sessionSelectionnee.dateHeure, 'HH:mm', { locale: fr })}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Fin prévue:</span>
                      <span className="font-medium">
                        {format(new Date(sessionSelectionnee.dateHeure.getTime() + sessionSelectionnee.duree * 60000), 'HH:mm', { locale: fr })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {sessionSelectionnee.evaluation && (
                <div>
                  <h5 className="font-medium text-gray-900 mb-2">Évaluation</h5>
                  <div className="flex items-center space-x-2 mb-2">
                    <div className="flex items-center">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={16}
                          className={star <= sessionSelectionnee.evaluation! ? 'text-yellow-400 fill-current' : 'text-gray-300'}
                        />
                      ))}
                    </div>
                    <span className="font-medium">{sessionSelectionnee.evaluation}/5</span>
                  </div>
                  {sessionSelectionnee.notes && (
                    <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                      {sessionSelectionnee.notes}
                    </p>
                  )}
                </div>
              )}

              {sessionSelectionnee.lienVideo && sessionSelectionnee.statut === 'programmee' && (
                <div>
                  <h5 className="font-medium text-gray-900 mb-2">Accès à la session</h5>
                  <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                    <Video size={20} />
                    <span>Rejoindre la session</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setModalDetails(false)}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Fermer
              </button>
              {utilisateurConnecte?.role === 'tuteur' && sessionSelectionnee.statut === 'programmee' && (
                <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                  Modifier
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VoirToutesSessions;