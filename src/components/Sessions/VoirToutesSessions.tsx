import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Users, MapPin, Video, Filter, Search, Eye, Edit, Trash2, Star, Loader2, Check, CreditCard, DollarSign, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import { sessionsAPI, reservationsAPI } from '../../lib/api';
import ModalPaiementReservation from '../Paiements/ModalPaiementReservation';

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
  paiement_reussi?: boolean; // Statut de paiement pour les élèves
  peut_acceder_video?: boolean; // Si l'élève peut accéder à la vidéo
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
  const [reservationAPayer, setReservationAPayer] = useState<Session | null>(null);
  const [modalPaiement, setModalPaiement] = useState(false);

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

      // Charger les sessions ET les réservations (pour les élèves, les tuteurs et les admins)
      const [sessionsResponse, reservationsResponse] = await Promise.all([
        sessionsAPI.list(params),
        (utilisateurConnecte?.role === 'eleve' || utilisateurConnecte?.role === 'tuteur' || utilisateurConnecte?.role === 'admin')
          ? reservationsAPI.list({})
          : Promise.resolve({ reservations: [] })
      ]) as any[];

      const sessionsRecues = sessionsResponse.sessions?.data || sessionsResponse.sessions || [];
      const reservationsRecues = (utilisateurConnecte?.role === 'eleve' || utilisateurConnecte?.role === 'tuteur' || utilisateurConnecte?.role === 'admin')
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
        type: 'session', // Pour distinguer des réservations
        paiement_reussi: s.paiement_reussi ?? (utilisateurConnecte?.role !== 'eleve' ? true : false), // Par défaut, les tuteurs ont accès
        peut_acceder_video: s.peut_acceder_video ?? (utilisateurConnecte?.role !== 'eleve' ? true : false)
      }));

      // Convertir les réservations en format Session pour les afficher aussi
      // Note: Les réservations confirmées créent automatiquement une session lors de la confirmation
      // Donc on ne doit afficher QUE les réservations en attente pour éviter les doublons
      // Les réservations confirmées seront affichées comme sessions normales (avec le bon statut: programmee, en_cours, terminee)
      const reservationsAdaptees: Session[] = reservationsRecues
        .filter((r: any) => {
          // Afficher seulement les réservations en attente
          // Les réservations confirmées sont déjà converties en sessions et affichées dans sessionsAdaptees
          return r.statut === 'en_attente';
        })
        .map((r: any) => {
          // Vérifier si la réservation a un paiement réussi
          const aPaiementReussi = r.paiements && Array.isArray(r.paiements) && r.paiements.some((p: any) => p.statut === 'reussie');
          
          return {
            id: `reservation-${r.id}`,
            titre: r.cours?.titre || 'Réservation',
            tuteur: r.tuteur?.user ? `${r.tuteur.user.prenom} ${r.tuteur.user.nom}` : 'Tuteur',
            eleve: r.eleve?.user ? `${r.eleve.user.prenom} ${r.eleve.user.nom}` : 'Élève',
            matiere: r.cours?.matiere?.nom || 'Matière',
            dateHeure: new Date(r.date_heure_souhaitee),
            duree: r.duree_minutes || 60,
            statut: 'en_attente',
            prix: r.prix || 0,
            lienVideo: undefined,
            evaluation: undefined,
            notes: r.notes,
            type: 'reservation', // Pour distinguer des sessions
            reservationId: r.id.toString(), // ID de la réservation pour la confirmation/annulation
            paiement_reussi: aPaiementReussi || false // Statut de paiement
          };
        });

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

      {/* Message de guidance pour les élèves - Étape 3: Paiement */}
      {utilisateurConnecte?.role === 'eleve' && sessionsFiltrees.some(s => s.type === 'reservation' && !s.paiement_reussi) && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200 p-6 mb-6">
          <div className="flex items-start space-x-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CreditCard className="text-green-600" size={24} />
              </div>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Étape 3 : Payer pour accéder au cours
              </h3>
              <p className="text-sm text-gray-700 mb-3">
                Vous avez des réservations en attente de paiement. Une fois le paiement effectué, vous pourrez accéder au contenu complet du cours.
              </p>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <CheckCircle className="text-green-600" size={16} />
                <span>✓ Étape 1 : Trouver un tuteur - Terminée</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-600 mt-1">
                <CheckCircle className="text-green-600" size={16} />
                <span>✓ Étape 2 : Réserver une session - Terminée</span>
              </div>
              <div className="flex items-center space-x-2 text-sm font-medium text-blue-600 mt-2">
                <CreditCard className="text-blue-600" size={16} />
                <span>→ Étape 3 : Payer maintenant (en cours)</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Liste des sessions */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            Sessions ({sessionsFiltrees.length})
          </h3>
        </div>

        <div className="divide-y divide-gray-200">
          {sessionsFiltrees.map((session) => (
            <div key={session.id} className={`p-6 hover:bg-gray-50 transition-colors ${
              session.type === 'reservation' && !session.paiement_reussi && utilisateurConnecte?.role === 'eleve'
                ? 'bg-orange-50 border-l-4 border-l-orange-500' 
                : ''
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  {/* Badge pour réservation en attente de paiement */}
                  {session.type === 'reservation' && !session.paiement_reussi && utilisateurConnecte?.role === 'eleve' && (
                    <div className="mb-2 flex items-center space-x-2">
                      <span className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-medium flex items-center space-x-1">
                        <CreditCard size={12} />
                        <span>Paiement requis - {session.prix.toLocaleString()} CFA</span>
                      </span>
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-3 mb-3 gap-2">
                    <h4 className="text-base sm:text-lg font-semibold text-gray-900 truncate flex-1 min-w-0">{session.titre}</h4>
                    <div className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium border flex-shrink-0 ${obtenirCouleurStatut(session.statut)}`}>
                      {obtenirIconeStatut(session.statut)}
                      <span className="ml-1 capitalize whitespace-nowrap">
                        {session.type === 'reservation' && session.statut === 'en_attente' ? 'Réservation en attente' : session.statut.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-sm text-gray-600 mb-3">
                    <div className="flex items-center min-w-0">
                      <Users size={16} className="mr-2 flex-shrink-0" />
                      <span className="truncate" title={utilisateurConnecte?.role === 'tuteur' ? session.eleve : session.tuteur}>
                        {utilisateurConnecte?.role === 'tuteur'
                          ? `Élève: ${session.eleve}`
                          : `Tuteur: ${session.tuteur}`
                        }
                      </span>
                    </div>
                    <div className="flex items-center min-w-0">
                      <Clock size={16} className="mr-2 flex-shrink-0" />
                      <span className="truncate">{format(session.dateHeure, 'dd/MM/yyyy HH:mm', { locale: fr })}</span>
                    </div>
                    <div className="flex items-center min-w-0">
                      <MapPin size={16} className="mr-2 flex-shrink-0" />
                      <span className="truncate">{session.matiere} • {session.duree}min</span>
                    </div>
                    <div className="flex items-center min-w-0">
                      <span className="font-semibold text-blue-600 truncate">{session.prix.toLocaleString()} CFA</span>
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
                    utilisateurConnecte?.role === 'eleve' && !session.paiement_reussi ? (
                      <button 
                        onClick={() => {
                          setErreur(`Paiement requis pour accéder à cette session. Prix: ${session.prix.toLocaleString()} CFA`);
                          // Optionnel : rediriger vers la page de paiement
                          window.dispatchEvent(new CustomEvent('navigation', { detail: { onglet: 'paiements-locaux' } }));
                        }}
                        className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg transition-colors" 
                        title="Paiement requis pour accéder à la session"
                      >
                        <Video size={20} />
                      </button>
                    ) : (
                      <button 
                        onClick={async () => {
                          try {
                            setErreur(null);
                            const response = await sessionsAPI.join(session.id);
                            if (response.success && response.lien_videoconference) {
                              window.open(response.lien_videoconference, '_blank');
                            }
                          } catch (error: any) {
                            console.error('Erreur lors de la récupération du lien:', error);
                            if (error?.response?.status === 402) {
                              setErreur('Paiement requis pour accéder à cette session');
                              // Rediriger vers la page de paiement
                              setTimeout(() => {
                                window.dispatchEvent(new CustomEvent('navigation', { detail: { onglet: 'paiements-locaux' } }));
                              }, 2000);
                            } else {
                              const messageErreur = error?.response?.data?.message 
                                || error?.message 
                                || 'Erreur lors de l\'accès à la session';
                              setErreur(messageErreur);
                            }
                            setTimeout(() => setErreur(null), 5000);
                          }
                        }}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" 
                        title="Rejoindre la session"
                      >
                        <Video size={20} />
                      </button>
                    )
                  )}
                  <button
                    onClick={() => ouvrirModalDetails(session)}
                    className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Voir les détails"
                  >
                    <Eye size={20} />
                  </button>
                  
                  {/* Bouton pour payer une réservation (élèves) */}
                  {utilisateurConnecte?.role === 'eleve' && session.type === 'reservation' && 
                   (session.statut === 'en_attente' || session.statut === 'programmee') && 
                   session.reservationId && !session.paiement_reussi && (
                    <button
                      onClick={() => {
                        setReservationAPayer(session);
                        setModalPaiement(true);
                      }}
                      className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                      title="Payer la réservation"
                    >
                      <CreditCard size={20} />
                    </button>
                  )}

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
                    <>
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
                      <button
                        onClick={async () => {
                          if (window.confirm('Voulez-vous annuler cette réservation ? Cette action ne peut être effectuée qu\'au moins 24 heures avant la date prévue.')) {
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
                        title="Annuler la réservation (au moins 24h avant)"
                      >
                        <Trash2 size={20} />
                      </button>
                    </>
                  )}

                  {/* Boutons pour les tuteurs : Annuler une réservation confirmée */}
                  {utilisateurConnecte?.role === 'tuteur' && session.type === 'reservation' && session.statut === 'programmee' && session.reservationId && (
                    <button
                      onClick={async () => {
                        if (window.confirm('Voulez-vous annuler cette réservation confirmée ? Cette action ne peut être effectuée qu\'au moins 24 heures avant la date prévue.')) {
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
                      title="Annuler la réservation (au moins 24h avant)"
                    >
                      <Trash2 size={20} />
                    </button>
                  )}

                  {/* Boutons pour les admins : Annuler une réservation */}
                  {utilisateurConnecte?.role === 'admin' && session.type === 'reservation' && (session.statut === 'en_attente' || session.statut === 'programmee') && session.reservationId && (
                    <button
                      onClick={async () => {
                        if (window.confirm('Voulez-vous annuler cette réservation en tant qu\'administrateur ?')) {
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
                      title="Annuler la réservation (admin)"
                    >
                      <Trash2 size={20} />
                    </button>
                  )}

                  {/* Boutons pour les tuteurs : Gérer les sessions programmées */}
                  {utilisateurConnecte?.role === 'tuteur' && session.statut === 'programmee' && session.type !== 'reservation' && !session.id.startsWith('reservation-') && (
                    <>
                      <button 
                        onClick={async () => {
                          // Naviguer vers la page de modification ou ouvrir un modal
                          sessionStorage.setItem('sessionAModifier', session.id);
                          window.dispatchEvent(new CustomEvent('navigation', { detail: { onglet: 'mes-eleves' } }));
                        }}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" 
                        title="Modifier la session"
                      >
                        <Edit size={20} />
                      </button>
                      <button 
                        onClick={async () => {
                          if (window.confirm('Voulez-vous vraiment supprimer cette session ?')) {
                            try {
                              setErreur(null);
                              await sessionsAPI.delete(session.id);
                              await chargerSessions();
                            } catch (error: any) {
                              console.error('Erreur suppression:', error);
                              const messageErreur = error?.response?.data?.message
                                || error?.message
                                || 'Erreur lors de la suppression';
                              setErreur(messageErreur);
                              setTimeout(() => setErreur(null), 5000);
                            }
                          }
                        }}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" 
                        title="Supprimer la session"
                      >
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

              {sessionSelectionnee.lienVideo && (sessionSelectionnee.statut === 'programmee' || sessionSelectionnee.statut === 'en_cours') && (
                <div>
                  <h5 className="font-medium text-gray-900 mb-2">Accès à la session</h5>
                  {utilisateurConnecte?.role === 'eleve' && !sessionSelectionnee.paiement_reussi ? (
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                      <p className="text-orange-800 mb-3">
                        <strong>Paiement requis</strong> pour accéder à cette session.
                      </p>
                      <p className="text-sm text-orange-700 mb-3">
                        Prix: <strong>{sessionSelectionnee.prix.toLocaleString()} CFA</strong>
                      </p>
                      <button 
                        onClick={() => {
                          window.dispatchEvent(new CustomEvent('navigation', { detail: { onglet: 'paiements-locaux' } }));
                        }}
                        className="flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                      >
                        <Video size={20} />
                        <span>Payer et accéder</span>
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={async () => {
                        try {
                          setErreur(null);
                          const response = await sessionsAPI.join(sessionSelectionnee.id);
                          if (response.success && response.lien_videoconference) {
                            window.open(response.lien_videoconference, '_blank');
                          }
                        } catch (error: any) {
                          console.error('Erreur lors de la récupération du lien:', error);
                          if (error?.response?.status === 402) {
                            setErreur('Paiement requis pour accéder à cette session');
                            setTimeout(() => {
                              window.dispatchEvent(new CustomEvent('navigation', { detail: { onglet: 'paiements-locaux' } }));
                            }, 2000);
                          } else {
                            const messageErreur = error?.response?.data?.message 
                              || error?.message 
                              || 'Erreur lors de l\'accès à la session';
                            setErreur(messageErreur);
                          }
                          setTimeout(() => setErreur(null), 5000);
                        }
                      }}
                      className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Video size={20} />
                      <span>Rejoindre la session</span>
                    </button>
                  )}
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
              
              {/* Bouton pour payer une réservation (élèves) */}
              {utilisateurConnecte?.role === 'eleve' && sessionSelectionnee.type === 'reservation' && 
               (sessionSelectionnee.statut === 'en_attente' || sessionSelectionnee.statut === 'programmee') && 
               sessionSelectionnee.reservationId && !sessionSelectionnee.paiement_reussi && (
                <button
                  onClick={() => {
                    setModalDetails(false);
                    setReservationAPayer(sessionSelectionnee);
                    setModalPaiement(true);
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
                >
                  <CreditCard size={20} />
                  <span>Payer ({sessionSelectionnee.prix.toLocaleString()} CFA)</span>
                </button>
              )}

              {/* Seuls les tuteurs peuvent modifier leurs sessions */}
              {utilisateurConnecte?.role === 'tuteur' && sessionSelectionnee.statut === 'programmee' && sessionSelectionnee.type !== 'reservation' && !sessionSelectionnee.id.startsWith('reservation-') && (
                <>
                  <button 
                    onClick={() => {
                      sessionStorage.setItem('sessionAModifier', sessionSelectionnee.id);
                      setModalDetails(false);
                      window.dispatchEvent(new CustomEvent('navigation', { detail: { onglet: 'mes-eleves' } }));
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Modifier
                  </button>
                  <button 
                    onClick={async () => {
                      if (window.confirm('Voulez-vous vraiment supprimer cette session ?')) {
                        try {
                          setErreur(null);
                          await sessionsAPI.delete(sessionSelectionnee.id);
                          setModalDetails(false);
                          await chargerSessions();
                        } catch (error: any) {
                          console.error('Erreur suppression:', error);
                          const messageErreur = error?.response?.data?.message
                            || error?.message
                            || 'Erreur lors de la suppression';
                          setErreur(messageErreur);
                          setTimeout(() => setErreur(null), 5000);
                        }
                      }
                    }}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Supprimer
                  </button>
                </>
              )}
              {/* Les élèves peuvent annuler leurs réservations en attente ou confirmées (au moins 24h avant) */}
              {utilisateurConnecte?.role === 'eleve' && sessionSelectionnee.type === 'reservation' && (sessionSelectionnee.statut === 'en_attente' || sessionSelectionnee.statut === 'programmee') && sessionSelectionnee.reservationId && (
                <button 
                  onClick={async () => {
                    if (window.confirm('Voulez-vous annuler cette réservation ? Cette action ne peut être effectuée qu\'au moins 24 heures avant la date prévue.')) {
                      try {
                        setErreur(null);
                        await reservationsAPI.cancel(sessionSelectionnee.reservationId!);
                        setModalDetails(false);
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
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Annuler la réservation
                </button>
              )}

              {/* Les tuteurs peuvent annuler les réservations qui leur sont adressées (au moins 24h avant) */}
              {utilisateurConnecte?.role === 'tuteur' && sessionSelectionnee.type === 'reservation' && (sessionSelectionnee.statut === 'en_attente' || sessionSelectionnee.statut === 'programmee') && sessionSelectionnee.reservationId && (
                <button 
                  onClick={async () => {
                    if (window.confirm('Voulez-vous annuler cette réservation ? Cette action ne peut être effectuée qu\'au moins 24 heures avant la date prévue.')) {
                      try {
                        setErreur(null);
                        await reservationsAPI.cancel(sessionSelectionnee.reservationId!);
                        setModalDetails(false);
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
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Annuler la réservation
                </button>
              )}

              {/* Les admins peuvent annuler toutes les réservations (sans restriction de 24h) */}
              {utilisateurConnecte?.role === 'admin' && sessionSelectionnee.type === 'reservation' && (sessionSelectionnee.statut === 'en_attente' || sessionSelectionnee.statut === 'programmee') && sessionSelectionnee.reservationId && (
                <button 
                  onClick={async () => {
                    if (window.confirm('Voulez-vous annuler cette réservation en tant qu\'administrateur ?')) {
                      try {
                        setErreur(null);
                        await reservationsAPI.cancel(sessionSelectionnee.reservationId!);
                        setModalDetails(false);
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
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Annuler la réservation (admin)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de paiement pour réservation */}
      {modalPaiement && reservationAPayer && (
        <ModalPaiementReservation
          reservation={{
            id: reservationAPayer.reservationId!,
            titre: reservationAPayer.titre,
            tuteur: reservationAPayer.tuteur,
            prix: reservationAPayer.prix,
            dateHeure: reservationAPayer.dateHeure
          }}
          onClose={() => {
            setModalPaiement(false);
            setReservationAPayer(null);
          }}
          onPaiementReussi={() => {
            chargerSessions();
          }}
        />
      )}
    </div>
  );
};

export default VoirToutesSessions;