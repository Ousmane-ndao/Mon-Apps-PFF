import React, { useState, useEffect } from 'react';
import { Calendar, Clock, User, MapPin, Video, Check, X, AlertCircle, Loader2, Info } from 'lucide-react';
import { format, addDays, startOfWeek, addWeeks, isSameDay, isToday } from 'date-fns';
import { fr } from 'date-fns/locale';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import { reservationsAPI, coursAPI, referencesAPI, tuteursAPI, sessionsAPI } from '../../lib/api';

interface CreneauDisponible {
  id: string;
  tuteurId: string;
  tuteurNom: string;
  tuteurMatiere: string;
  coursId?: string; // ID du cours pour la réservation
  sessionId?: string; // ID de la session si c'est une session existante
  date: Date;
  heureDebut: string;
  heureFin: string;
  prix: number;
  disponible: boolean;
  type: 'individuel' | 'groupe';
  estReservation?: boolean; // Si c'est une réservation de l'utilisateur
  reservationId?: string; // ID de la réservation
  statutReservation?: 'en_attente' | 'confirmee' | 'annulee' | 'expiree'; // Statut de la réservation
}

interface Reservation {
  id: string;
  tuteurId?: string;
  tuteurNom?: string;
  coursId?: string;
  coursNom?: string;
  matiereNom?: string;
  statut: 'en_attente' | 'confirmee' | 'annulee' | 'terminee' | 'expiree';
  dateHeureSouhaitee: Date;
  prix?: number;
  notes?: string;
  dureeMinutes?: number; // Durée de la réservation en minutes
}

const SystemeReservation: React.FC = () => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [dateSelectionnee, setDateSelectionnee] = useState(new Date());
  const [creneauSelectionne, setCreneauSelectionne] = useState<CreneauDisponible | null>(null);
  const [modalReservation, setModalReservation] = useState(false);
  const [filtreMatiere, setFiltreMatiere] = useState('tous');
  const [filtreType, setFiltreType] = useState('tous');
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [creneauxDisponibles, setCreneauxDisponibles] = useState<CreneauDisponible[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [matieres, setMatieres] = useState<string[]>([]);
  const [notesReservation, setNotesReservation] = useState('');
  const [tuteurs, setTuteurs] = useState<any[]>([]);
  const [coursDisponibles, setCoursDisponibles] = useState<any[]>([]);
  const [modalReservationPersonnalisee, setModalReservationPersonnalisee] = useState(false);
  const [tuteurSelectionne, setTuteurSelectionne] = useState<any | null>(null);
  const [coursSelectionne, setCoursSelectionne] = useState<any | null>(null);
  const [dateReservationPersonnalisee, setDateReservationPersonnalisee] = useState('');
  const [heureReservationPersonnalisee, setHeureReservationPersonnalisee] = useState('');
  const [dureeReservationPersonnalisee, setDureeReservationPersonnalisee] = useState(60);

  useEffect(() => {
    chargerDonnees();
  }, [dateSelectionnee, filtreMatiere, filtreType]);

  useEffect(() => {
    // Seulement pour les élèves
    if (utilisateurConnecte?.role !== 'eleve') return;
    
    // Vérifier si un tuteurId a été passé via sessionStorage après le chargement des tuteurs
    const tuteurIdFromStorage = sessionStorage.getItem('tuteurIdReservation');
    if (tuteurIdFromStorage && tuteurs.length > 0 && !tuteurSelectionne) {
      sessionStorage.removeItem('tuteurIdReservation');
      const tuteur = tuteurs.find(t => t.id?.toString() === tuteurIdFromStorage);
      if (tuteur) {
        setTuteurSelectionne(tuteur);
        setModalReservationPersonnalisee(true);
      }
    }
  }, [tuteurs, tuteurSelectionne, utilisateurConnecte?.role]);

  const chargerDonnees = async () => {
    try {
      setChargement(true);
      setErreur(null);

      // Charger les matières
      const responseMatieres = await referencesAPI.matieres();
      const matieresRecues = responseMatieres.matieres || [];
      setMatieres(matieresRecues.map((m: any) => m.nom));

      // Charger les tuteurs disponibles (pour réservation personnalisée)
      const responseTuteurs = await tuteursAPI.list({});
      const tuteursRecus = responseTuteurs.tuteurs?.data || responseTuteurs.tuteurs || [];
      setTuteurs(tuteursRecus);

      // Charger les cours disponibles (pour réservation personnalisée)
      const responseCours = await coursAPI.list({ statut: 'publie' });
      const coursRecus = responseCours.cours?.data || responseCours.cours || [];
      setCoursDisponibles(coursRecus);

      // Charger les réservations existantes d'abord (pour exclure les créneaux réservés)
      // Le backend filtre automatiquement par utilisateur connecté
      const responseReservations = await reservationsAPI.list({}) as any;
      const reservationsRecues = responseReservations.reservations?.data || responseReservations.reservations || [];

      const reservationsAdaptees: Reservation[] = reservationsRecues.map((r: any) => ({
        id: r.id.toString(),
        tuteurId: r.tuteur?.id?.toString(),
        tuteurNom: r.tuteur?.user ? `${r.tuteur.user.prenom} ${r.tuteur.user.nom}` : 'Tuteur',
        coursId: r.cours?.id?.toString(),
        coursNom: r.cours?.titre,
        matiereNom: r.cours?.matiere?.nom || 'Matière',
        statut: r.statut || 'en_attente',
        dateHeureSouhaitee: new Date(r.date_heure_souhaitee),
        prix: r.prix || 0,
        notes: r.notes,
        dureeMinutes: r.duree_minutes || 60 // Durée de la réservation en minutes
      }));

      setReservations(reservationsAdaptees);

      // Note: On ne crée pas un Set pour exclure les créneaux réservés par l'utilisateur
      // car les réservations de l'utilisateur seront affichées dans le calendrier
      // Le backend filtre déjà les réservations par utilisateur connecté
      // Donc toutes les réservations retournées sont celles de l'utilisateur connecté

      // Charger les sessions programmées disponibles (sans élève assigné)
      const debutSemaine = startOfWeek(dateSelectionnee, { weekStartsOn: 1 });
      const finSemaine = addDays(debutSemaine, 7);

      const paramsSessions: any = {
        statut: 'programmee',
        date_debut: debutSemaine.toISOString().split('T')[0],
        date_fin: finSemaine.toISOString().split('T')[0]
      };

      // Filtrer par matière si sélectionnée
      if (filtreMatiere !== 'tous') {
        const matiere = matieresRecues.find((m: any) => m.nom === filtreMatiere);
        if (matiere) {
          paramsSessions.matiere_id = matiere.id;
        }
      }

      const responseSessions = await sessionsAPI.list(paramsSessions);
      const sessionsRecues = responseSessions.sessions?.data || responseSessions.sessions || [];

      // Filtrer les sessions qui peuvent être réservées (sans élève assigné)
      const sessionsDisponibles = sessionsRecues.filter((s: any) => 
        !s.eleve_id && s.statut === 'programmee'
      );

      // Convertir les sessions en créneaux et exclure ceux déjà réservés
      const creneauxSessions: CreneauDisponible[] = sessionsDisponibles
        .map((session: any) => {
          const dateSession = new Date(session.date_heure_debut);
          const heureDebut = format(dateSession, 'HH:mm');
          
          return {
            id: `session-${session.id}`,
            tuteurId: session.tuteur?.id?.toString() || '',
            tuteurNom: session.tuteur?.user ? `${session.tuteur.user.prenom} ${session.tuteur.user.nom}` : 'Tuteur',
            tuteurMatiere: session.cours?.matiere?.nom || 'Matière',
            coursId: session.cours?.id?.toString(), // Stocker l'ID du cours
            sessionId: session.id?.toString(), // Stocker l'ID de la session
            date: dateSession,
            heureDebut: heureDebut,
            heureFin: format(new Date(dateSession.getTime() + (session.duree_minutes || 60) * 60000), 'HH:mm'),
            prix: session.prix || session.cours?.prix || 0,
            disponible: true,
            type: session.cours?.nombre_eleves && session.cours.nombre_eleves > 1 ? 'groupe' : 'individuel',
            estReservation: false
          };
        })
        .filter(c => {
          // Ne pas afficher les sessions qui sont déjà réservées par cet utilisateur
          // (elles seront affichées comme réservations)
          const sessionDejaReservee = reservationsAdaptees.some(r => {
            if (r.statut === 'annulee' || r.statut === 'terminee') return false;
            const dateR = r.dateHeureSouhaitee;
            return r.tuteurId === c.tuteurId && 
                   format(dateR, 'yyyy-MM-dd') === format(c.date, 'yyyy-MM-dd') &&
                   format(dateR, 'HH:mm') === c.heureDebut;
          });
          return !sessionDejaReservee;
        })
        .filter(c => {
          // Filtrer par type si sélectionné
          if (filtreType !== 'tous') {
            return c.type === filtreType;
          }
          return true;
        });

      // Convertir les réservations de l'utilisateur en créneaux pour les afficher dans le calendrier
      console.log('Réservations adaptées:', reservationsAdaptees.map(r => ({
        id: r.id,
        date: format(r.dateHeureSouhaitee, 'dd/MM/yyyy HH:mm'),
        statut: r.statut
      })));
      console.log('Plage de la semaine:', {
        debut: format(debutSemaine, 'dd/MM/yyyy'),
        fin: format(finSemaine, 'dd/MM/yyyy')
      });
      
      const creneauxReservations: CreneauDisponible[] = reservationsAdaptees
        .filter(r => {
          // Afficher les réservations dans la semaine sélectionnée
          const dateReservation = r.dateHeureSouhaitee;
          // Comparer les dates (ignorer l'heure)
          const dateReservationOnly = new Date(dateReservation.getFullYear(), dateReservation.getMonth(), dateReservation.getDate());
          const debutSemaineOnly = new Date(debutSemaine.getFullYear(), debutSemaine.getMonth(), debutSemaine.getDate());
          const finSemaineOnly = new Date(finSemaine.getFullYear(), finSemaine.getMonth(), finSemaine.getDate());
          
          const dansLaSemaine = dateReservationOnly >= debutSemaineOnly && dateReservationOnly < finSemaineOnly;
          
          if (dansLaSemaine) {
            console.log('Réservation dans la semaine:', {
              id: r.id,
              date: format(dateReservation, 'dd/MM/yyyy HH:mm'),
              statut: r.statut
            });
          }
          
          return dansLaSemaine;
        })
        .map((r: Reservation) => {
          const dateReservation = r.dateHeureSouhaitee;
          const heureDebut = format(dateReservation, 'HH:mm');
          // Utiliser la durée de la réservation (par défaut 60 minutes)
          const dureeMinutes = r.dureeMinutes || 60;
          const heureFin = format(new Date(dateReservation.getTime() + dureeMinutes * 60000), 'HH:mm');
          
          return {
            id: `reservation-${r.id}`,
            tuteurId: r.tuteurId || '',
            tuteurNom: r.tuteurNom || 'Tuteur',
            tuteurMatiere: r.matiereNom || 'Matière',
            coursId: r.coursId,
            date: dateReservation,
            heureDebut: heureDebut,
            heureFin: heureFin,
            prix: r.prix || 0,
            disponible: false, // Les réservations ne sont pas "disponibles", elles sont déjà réservées
            type: 'individuel' as const, // Par défaut individuel, vous pouvez ajuster selon vos besoins
            estReservation: true,
            reservationId: r.id,
            statutReservation: r.statut
          };
        })
        .filter(c => {
          // Filtrer par matière si sélectionnée
          if (filtreMatiere !== 'tous') {
            return c.tuteurMatiere === filtreMatiere;
          }
          return true;
        })
        .filter(c => {
          // Filtrer par type si sélectionné
          if (filtreType !== 'tous') {
            return c.type === filtreType;
          }
          return true;
        });

      // Combiner les créneaux disponibles et les réservations
      const tousLesCreneaux = [...creneauxSessions, ...creneauxReservations];
      setCreneauxDisponibles(tousLesCreneaux);

    } catch (error: any) {
      console.error('Erreur lors du chargement des données:', error);
      setErreur(error.message || 'Erreur lors du chargement des données');
    } finally {
      setChargement(false);
    }
  };



  const obtenirCreneauxJour = (date: Date) => {
    // Comparer uniquement les dates (sans l'heure)
    const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    return creneauxDisponibles.filter(creneau => {
      const creneauDateOnly = new Date(creneau.date.getFullYear(), creneau.date.getMonth(), creneau.date.getDate());
      const datesMatch = creneauDateOnly.getTime() === dateOnly.getTime();
      
      // Les filtres sont déjà appliqués lors de la création des créneaux, mais on peut les vérifier ici aussi
      const matiereMatch = filtreMatiere === 'tous' || creneau.tuteurMatiere === filtreMatiere;
      const typeMatch = filtreType === 'tous' || creneau.type === filtreType;
      
      return datesMatch && matiereMatch && typeMatch;
    });
  };

  const obtenirCouleurStatut = (statut: string) => {
    switch (statut) {
      case 'confirmee': return 'bg-green-100 text-green-800';
      case 'en_attente': return 'bg-yellow-100 text-yellow-800';
      case 'annulee': return 'bg-red-100 text-red-800';
      case 'expiree': return 'bg-orange-100 text-orange-800 border border-orange-200';
      case 'terminee': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const gererReservation = async () => {
    if (!creneauSelectionne || !utilisateurConnecte) return;

    try {
      setErreur(null);
      
      // Utiliser le coursId stocké dans le créneau, ou null si pas disponible
      const coursId = creneauSelectionne.coursId ? parseInt(creneauSelectionne.coursId) : null;
      
      // Calculer la date/heure complète
      const [heures, minutes] = creneauSelectionne.heureDebut.split(':').map(Number);
      const dateHeureSouhaitee = new Date(creneauSelectionne.date);
      dateHeureSouhaitee.setHours(heures, minutes, 0, 0);

      // Calculer la durée
      const [heuresFin, minutesFin] = creneauSelectionne.heureFin.split(':').map(Number);
      const dateHeureFin = new Date(creneauSelectionne.date);
      dateHeureFin.setHours(heuresFin, minutesFin, 0, 0);
      const dureeMinutes = Math.round((dateHeureFin.getTime() - dateHeureSouhaitee.getTime()) / 60000);

      console.log('Création de réservation:', {
        tuteur_id: parseInt(creneauSelectionne.tuteurId),
        cours_id: coursId,
        date_heure_souhaitee: dateHeureSouhaitee.toISOString(),
        duree_minutes: dureeMinutes,
        prix: creneauSelectionne.prix
      });

      const response = await reservationsAPI.create({
        tuteur_id: parseInt(creneauSelectionne.tuteurId),
        cours_id: coursId,
        date_heure_souhaitee: dateHeureSouhaitee.toISOString(),
        duree_minutes: dureeMinutes,
        prix: creneauSelectionne.prix,
        notes: notesReservation || null
      });

      console.log('Réservation créée:', response);

      setModalReservation(false);
      setCreneauSelectionne(null);
      setNotesReservation('');
      
      // Afficher un message de succès
      setErreur(null);
      
      // Recharger les données
      await chargerDonnees();
    } catch (error: any) {
      console.error('Erreur lors de la réservation:', error);
      const messageErreur = error?.response?.data?.message 
        || error?.message 
        || 'Erreur lors de la réservation';
      setErreur(messageErreur);
      // Garder l'erreur visible pendant 5 secondes
      setTimeout(() => setErreur(null), 5000);
    }
  };

  const prochainsSeptJours = Array.from({ length: 7 }, (_, i) => 
    addDays(startOfWeek(dateSelectionnee, { weekStartsOn: 1 }), i)
  );

  if (chargement) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-blue-600" size={48} />
        <span className="ml-3 text-gray-600">Chargement des créneaux...</span>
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

      {/* Message de guidance pour les élèves */}
      {utilisateurConnecte?.role === 'eleve' && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200 p-6">
          <div className="flex items-start space-x-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <Info className="text-green-600" size={24} />
              </div>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Étape 2 : Réserver une session
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center font-semibold text-sm">
                    ✓
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">Trouver un tuteur</p>
                    <p className="text-xs text-gray-600 mt-1">Terminé</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-green-600 text-white rounded-full flex items-center justify-center font-semibold text-sm">
                    2
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">Réserver</p>
                    <p className="text-xs text-gray-600 mt-1">Vous êtes ici</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-gray-300 text-white rounded-full flex items-center justify-center font-semibold text-sm">
                    3
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">Payer</p>
                    <p className="text-xs text-gray-600 mt-1">Après la réservation</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-gray-300 text-white rounded-full flex items-center justify-center font-semibold text-sm">
                    4
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">Accéder</p>
                    <p className="text-xs text-gray-600 mt-1">Après le paiement</p>
                  </div>
                </div>
              </div>
              <div className="mt-4 p-3 bg-green-100 rounded-lg">
                <p className="text-sm text-green-800">
                  <strong>Étape actuelle :</strong> Réservez une session ci-dessous. Après la réservation, vous pourrez payer pour accéder au contenu complet du cours.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          <div className="flex-1 min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center">
              <Calendar className="mr-2 sm:mr-3 text-blue-600 flex-shrink-0" size={24} />
              <span className="truncate">Réserver une Session</span>
            </h2>
            <p className="text-sm sm:text-base text-gray-600 mt-1">
              Trouvez et réservez des créneaux avec vos tuteurs préférés
            </p>
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Matière
            </label>
            <select
              value={filtreMatiere}
              onChange={(e) => setFiltreMatiere(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="tous">Toutes les matières</option>
              {matieres.map(matiere => (
                <option key={matiere} value={matiere}>{matiere}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Type de session
            </label>
            <select
              value={filtreType}
              onChange={(e) => setFiltreType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="tous">Tous les types</option>
              <option value="individuel">Cours individuel</option>
              <option value="groupe">Cours en groupe</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Semaine
            </label>
            <div className="flex space-x-2">
              <button
                onClick={() => setDateSelectionnee(addWeeks(dateSelectionnee, -1))}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-blue-50 hover:border-blue-300 active:scale-95 transition-all duration-200 shadow-sm hover:shadow-md flex items-center justify-center min-w-[40px]"
                title="Semaine précédente"
                aria-label="Semaine précédente"
              >
                <span className="text-lg font-semibold text-gray-700 hover:text-blue-600">←</span>
              </button>
              <button
                onClick={() => setDateSelectionnee(addWeeks(dateSelectionnee, 1))}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-blue-50 hover:border-blue-300 active:scale-95 transition-all duration-200 shadow-sm hover:shadow-md flex items-center justify-center min-w-[40px]"
                title="Semaine suivante"
                aria-label="Semaine suivante"
              >
                <span className="text-lg font-semibold text-gray-700 hover:text-blue-600">→</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bouton pour créer une réservation personnalisée - Seulement pour les élèves */}
      {utilisateurConnecte?.role === 'eleve' && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl shadow-sm border border-blue-200 p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">
                Pas de créneau disponible ?
              </h3>
              <p className="text-sm text-gray-600">
                Réservez directement avec un tuteur en choisissant votre propre créneau
              </p>
            </div>
            <button
              onClick={() => setModalReservationPersonnalisee(true)}
              className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm hover:shadow-md"
            >
              <Calendar size={20} />
              <span>Créer une Réservation Personnalisée</span>
            </button>
          </div>
        </div>
      )}

      {/* Calendrier des créneaux */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 space-y-2 sm:space-y-0">
          <div className="flex-1">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900">
              Créneaux Disponibles - Semaine du {format(startOfWeek(dateSelectionnee, { weekStartsOn: 1 }), 'd MMMM', { locale: fr })} au {format(addDays(startOfWeek(dateSelectionnee, { weekStartsOn: 1 }), 6), 'd MMMM yyyy', { locale: fr })}
            </h3>
            <button
              onClick={() => {
                const aujourdhui = new Date();
                setDateSelectionnee(aujourdhui);
              }}
              className="text-xs sm:text-sm text-blue-600 hover:text-blue-700 hover:underline mt-1"
            >
              Revenir à aujourd'hui
            </button>
          </div>
          {creneauxDisponibles.length === 0 && (
            <span className="text-xs sm:text-sm text-gray-500">
              Aucun créneau pré-programmé disponible
            </span>
          )}
        </div>

        {/* Container avec scroll horizontal sur mobile */}
        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
          <div className="grid grid-cols-7 gap-2 sm:gap-3 lg:gap-4 min-w-[700px] sm:min-w-0">
            {prochainsSeptJours.map((jour, index) => (
              <div key={index} className="min-w-0 flex flex-col min-h-[200px]">
                {/* En-tête du jour */}
                <div className={`text-center mb-2 sm:mb-3 p-2 rounded-lg flex-shrink-0 ${
                  isToday(jour) 
                    ? 'bg-blue-100 border-2 border-blue-500' 
                    : 'bg-gray-50'
                }`}>
                  <p className={`text-xs sm:text-sm font-medium truncate ${
                    isToday(jour) ? 'text-blue-700' : 'text-gray-600'
                  }`}>
                    {format(jour, 'EEE', { locale: fr })}
                  </p>
                  <div className="flex items-center justify-center space-x-1">
                    <p className={`text-base sm:text-lg font-semibold ${
                      isToday(jour) ? 'text-blue-900' : 'text-gray-900'
                    }`}>
                      {format(jour, 'd')}
                    </p>
                    {isToday(jour) && (
                      <span className="text-xs font-medium text-blue-600">Aujourd'hui</span>
                    )}
                  </div>
                </div>

                {/* Liste des créneaux */}
                <div className="flex-1 space-y-2 min-h-0 overflow-y-auto">
                  {obtenirCreneauxJour(jour).map((creneau) => (
                    <div
                      key={creneau.id}
                      className={`p-2 sm:p-3 rounded-lg border transition-all break-words overflow-hidden ${
                        creneau.estReservation
                          ? creneau.statutReservation === 'confirmee'
                            ? 'border-green-300 bg-green-50 cursor-pointer hover:bg-green-100'
                            : creneau.statutReservation === 'en_attente'
                            ? 'border-yellow-300 bg-yellow-50 cursor-pointer hover:bg-yellow-100'
                            : creneau.statutReservation === 'expiree'
                            ? 'border-orange-300 bg-orange-50'
                            : 'border-gray-200 bg-gray-50'
                          : creneau.disponible
                          ? 'border-blue-200 bg-blue-50 hover:bg-blue-100 cursor-pointer'
                          : 'border-gray-200 bg-gray-50 opacity-50'
                      }`}
                      onClick={() => {
                        if (creneau.estReservation) {
                          return;
                        } else if (creneau.disponible) {
                          setCreneauSelectionne(creneau);
                          setModalReservation(true);
                        }
                      }}
                    >
                      {creneau.estReservation && (
                        <div className="flex items-start justify-between mb-2 gap-1">
                          <span className={`px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-medium flex-shrink-0 ${
                            creneau.statutReservation === 'confirmee'
                              ? 'bg-green-200 text-green-800'
                              : creneau.statutReservation === 'en_attente'
                              ? 'bg-yellow-200 text-yellow-800'
                              : creneau.statutReservation === 'expiree'
                              ? 'bg-orange-200 text-orange-800'
                              : 'bg-gray-200 text-gray-800'
                          }`}>
                            {creneau.statutReservation === 'confirmee' ? '✓ Confirmée' : 
                             creneau.statutReservation === 'en_attente' ? '⏳ En attente' : 
                             creneau.statutReservation === 'expiree' ? '⚠️ Expirée' :
                             'Réservé'}
                          </span>
                          <span className="text-[10px] sm:text-xs font-medium text-gray-600 truncate ml-1">Votre réservation</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between mb-1 gap-1">
                        <span className={`text-[10px] sm:text-xs font-medium truncate ${
                          creneau.estReservation 
                            ? creneau.statutReservation === 'confirmee'
                              ? 'text-green-800'
                              : creneau.statutReservation === 'en_attente'
                              ? 'text-yellow-800'
                              : creneau.statutReservation === 'expiree'
                              ? 'text-orange-800'
                              : 'text-gray-700'
                            : 'text-blue-800'
                        }`}>
                          {creneau.heureDebut} - {creneau.heureFin}
                        </span>
                        {!creneau.estReservation && (
                          <span className={`px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs flex-shrink-0 ${
                            creneau.type === 'individuel' 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-orange-100 text-orange-700'
                          }`}>
                            {creneau.type === 'individuel' ? 'Ind.' : 'Groupe'}
                          </span>
                        )}
                      </div>
                      
                      <p className="text-xs sm:text-sm font-medium text-gray-900 mb-1 truncate" title={creneau.tuteurNom}>
                        {creneau.tuteurNom}
                      </p>
                      <p className="text-[10px] sm:text-xs text-gray-600 mb-2 truncate" title={creneau.tuteurMatiere}>
                        {creneau.tuteurMatiere}
                      </p>
                      <p className={`text-xs sm:text-sm font-bold truncate ${
                        creneau.estReservation 
                          ? creneau.statutReservation === 'confirmee'
                            ? 'text-green-600'
                            : creneau.statutReservation === 'en_attente'
                            ? 'text-yellow-600'
                            : creneau.statutReservation === 'expiree'
                            ? 'text-orange-600'
                            : 'text-gray-600'
                          : 'text-blue-600'
                      }`}>
                        {creneau.prix.toLocaleString()} CFA
                      </p>
                      {creneau.estReservation && creneau.statutReservation === 'en_attente' && creneau.reservationId && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm('Voulez-vous annuler cette réservation ?')) {
                              reservationsAPI.cancel(creneau.reservationId).then(() => {
                                chargerDonnees();
                              }).catch((error: any) => {
                                console.error('Erreur annulation:', error);
                                setErreur(error?.response?.data?.message || 'Erreur lors de l\'annulation');
                              });
                            }
                          }}
                          className="mt-2 w-full text-[10px] sm:text-xs text-red-600 hover:text-red-700 hover:underline"
                        >
                          Annuler
                        </button>
                      )}
                    </div>
                  ))}
                  
                  {obtenirCreneauxJour(jour).length === 0 && (
                    <div className="text-center py-3 sm:py-4 text-gray-500">
                      <p className="text-xs sm:text-sm">Aucun créneau</p>
                      {utilisateurConnecte?.role === 'eleve' && (
                        <button
                          onClick={() => {
                            setDateReservationPersonnalisee(format(jour, 'yyyy-MM-dd'));
                            setModalReservationPersonnalisee(true);
                          }}
                          className="mt-2 text-[10px] sm:text-xs text-blue-600 hover:text-blue-700 underline break-words"
                        >
                          Réserver ce jour
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mes réservations */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900">
            Mes Réservations ({reservations.length})
          </h3>
          <button
            onClick={chargerDonnees}
            className="text-xs sm:text-sm text-blue-600 hover:text-blue-700 font-medium self-start sm:self-auto"
          >
            Actualiser
          </button>
        </div>

        <div className="space-y-3">
          {reservations.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="mx-auto mb-3 text-gray-400" size={48} />
              <p className="text-sm">Aucune réservation</p>
              <p className="text-xs text-gray-400 mt-1">Réservez un créneau ci-dessus pour commencer</p>
            </div>
          ) : (
            reservations
              .filter(r => r.statut !== 'annulee' && r.statut !== 'terminee')
              .map((reservation) => (
              <div key={reservation.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow gap-3">
                <div className="flex items-start sm:items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
                  <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-lg flex-shrink-0">
                    <Calendar className="text-blue-600" size={18} />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-2 mb-1 gap-1">
                      <h4 className="font-medium text-gray-900 truncate">{reservation.tuteurNom || 'Tuteur'}</h4>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 self-start ${obtenirCouleurStatut(reservation.statut)}`}>
                        {reservation.statut === 'en_attente' ? 'En attente' : 
                         reservation.statut === 'confirmee' ? 'Confirmée' : 
                         reservation.statut === 'expiree' ? 'Expirée' :
                         reservation.statut}
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-4 text-xs sm:text-sm text-gray-600 gap-1 sm:gap-0">
                      <div className="flex items-center space-x-1 min-w-0">
                        <MapPin size={12} className="flex-shrink-0" />
                        <span className="truncate" title={reservation.matiereNom || reservation.coursNom || 'Matière'}>
                          {reservation.matiereNom || reservation.coursNom || 'Matière'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1 min-w-0">
                        <Clock size={12} className="flex-shrink-0" />
                        <span className="truncate">{format(reservation.dateHeureSouhaitee, 'dd/MM/yyyy à HH:mm', { locale: fr })}</span>
                      </div>
                      {reservation.prix && (
                        <div className="flex items-center space-x-1 min-w-0">
                          <span className="font-semibold text-blue-600 truncate">{reservation.prix.toLocaleString()} CFA</span>
                        </div>
                      )}
                    </div>
                    {reservation.notes && (
                      <p className="text-xs text-gray-500 mt-1 italic break-words">{reservation.notes}</p>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 self-start sm:self-auto">
                  {reservation.statut === 'confirmee' && (
                    <button 
                      className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                      title="Rejoindre la session"
                    >
                      <Video size={18} />
                    </button>
                  )}
                  {reservation.statut === 'en_attente' && (
                    <button 
                      onClick={async () => {
                        if (confirm('Voulez-vous annuler cette réservation ?')) {
                          try {
                            setErreur(null);
                            await reservationsAPI.cancel(reservation.id);
                            await chargerDonnees();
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
                      <X size={18} />
                    </button>
                  )}
                  {reservation.statut === 'expiree' && (
                    <div className="flex items-center space-x-1 text-xs text-orange-600">
                      <AlertCircle size={14} />
                      <span>Cette réservation est expirée. Réservez un nouveau créneau.</span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal de réservation personnalisée - Seulement pour les élèves */}
      {modalReservationPersonnalisee && utilisateurConnecte?.role === 'eleve' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Créer une Réservation Personnalisée
            </h3>
            
            {erreur && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                {erreur}
              </div>
            )}
            
            <form onSubmit={async (e) => {
              e.preventDefault();
              
              if (!tuteurSelectionne) {
                setErreur('Veuillez sélectionner un tuteur');
                return;
              }

              if (!dateReservationPersonnalisee || !heureReservationPersonnalisee) {
                setErreur('Veuillez sélectionner une date et une heure');
                return;
              }

              try {
                setErreur(null);
                
                // Créer la date/heure complète
                const dateHeureSouhaitee = new Date(`${dateReservationPersonnalisee}T${heureReservationPersonnalisee}:00`);
                
                // Vérifier que la date/heure est dans le futur
                if (dateHeureSouhaitee <= new Date()) {
                  setErreur('La date et l\'heure doivent être dans le futur');
                  return;
                }
                
                // Calculer le prix depuis le cours ou le tarif du tuteur
                // Si un cours est sélectionné, utiliser son prix
                // Sinon, calculer depuis le tarif horaire du tuteur
                let prix = 5000; // Prix par défaut
                if (coursSelectionne?.prix) {
                  prix = parseFloat(coursSelectionne.prix.toString());
                  // Ajuster selon la durée si nécessaire
                  const dureeHeures = dureeReservationPersonnalisee / 60;
                  prix = prix * dureeHeures;
                } else if (tuteurSelectionne?.tarif_horaire_min) {
                  const dureeHeures = dureeReservationPersonnalisee / 60;
                  prix = parseFloat(tuteurSelectionne.tarif_horaire_min.toString()) * dureeHeures;
                }
                
                // Vérifier que nous avons bien un ID de tuteur valide
                // L'ID peut être dans tuteur.id (ID du tuteur) ou tuteur.user.id (ID de l'utilisateur)
                // Nous devons utiliser l'ID du tuteur (table tuteurs), pas l'ID de l'utilisateur (table users)
                const tuteurId = tuteurSelectionne.id || tuteurSelectionne.tuteur_id || tuteurSelectionne.user?.tuteur_id;
                
                if (!tuteurId || tuteurId === 0) {
                  setErreur('ID du tuteur invalide. Veuillez réessayer.');
                  return;
                }
                
                console.log('Création réservation avec données:', {
                  tuteur_id: parseInt(tuteurId.toString()),
                  cours_id: coursSelectionne?.id ? parseInt(coursSelectionne.id.toString()) : null,
                  date_heure_souhaitee: dateHeureSouhaitee.toISOString(),
                  duree_minutes: dureeReservationPersonnalisee,
                  prix: Math.round(prix),
                  notes: notesReservation || null
                });
                
                const response = await reservationsAPI.create({
                  tuteur_id: parseInt(tuteurId.toString()),
                  cours_id: coursSelectionne?.id ? parseInt(coursSelectionne.id.toString()) : null,
                  date_heure_souhaitee: dateHeureSouhaitee.toISOString(),
                  duree_minutes: dureeReservationPersonnalisee,
                  prix: Math.round(prix),
                  notes: notesReservation || null
                });

                if (response.success) {
                  setModalReservationPersonnalisee(false);
                  setTuteurSelectionne(null);
                  setCoursSelectionne(null);
                  setDateReservationPersonnalisee('');
                  setHeureReservationPersonnalisee('');
                  setDureeReservationPersonnalisee(60);
                  setNotesReservation('');
                  setErreur(null);
                  await chargerDonnees();
                }
              } catch (error: any) {
                console.error('Erreur lors de la création de la réservation:', error);
                console.error('Détails complets de l\'erreur:', {
                  message: error?.message,
                  response: error?.response,
                  responseData: error?.response?.data,
                  stack: error?.stack
                });
                
                // Gérer les erreurs de validation
                if (error?.response?.data?.errors) {
                  const errors = error.response.data.errors;
                  const firstError = Object.values(errors)[0];
                  const message = Array.isArray(firstError) ? firstError[0] : firstError;
                  setErreur(message || 'Erreur de validation');
                } else {
                  // Afficher le message d'erreur du backend
                  const messageErreur = error?.response?.data?.error 
                    || error?.response?.data?.message 
                    || error?.message 
                    || 'Erreur lors de la création de la réservation. Vérifiez les logs pour plus de détails.';
                  setErreur(typeof messageErreur === 'string' ? messageErreur : JSON.stringify(messageErreur));
                }
              }
            }}>
              <div className="space-y-4">
                {/* Sélection du tuteur */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tuteur *
                  </label>
                  <select
                    value={tuteurSelectionne?.id?.toString() || ''}
                    onChange={(e) => {
                      const tuteur = tuteurs.find(t => t.id?.toString() === e.target.value);
                      setTuteurSelectionne(tuteur || null);
                      setCoursSelectionne(null); // Réinitialiser le cours
                    }}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Sélectionner un tuteur</option>
                    {tuteurs.map((tuteur: any) => (
                      <option key={tuteur.id} value={tuteur.id?.toString()}>
                        {tuteur.user?.prenom || ''} {tuteur.user?.nom || ''} 
                        {tuteur.specialites && tuteur.specialites.length > 0 && 
                          ` - ${tuteur.specialites.map((s: any) => s.nom || s.matiere?.nom || s).join(', ')}`
                        }
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sélection du cours (optionnel) - peut sélectionner plusieurs cours */}
                {tuteurSelectionne && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cours (optionnel - vous pouvez réserver plusieurs cours)
                    </label>
                    <select
                      value={coursSelectionne?.id?.toString() || ''}
                      onChange={(e) => {
                        const cours = coursDisponibles.find(c => 
                          c.id?.toString() === e.target.value && 
                          c.tuteur_id?.toString() === tuteurSelectionne.id?.toString()
                        );
                        setCoursSelectionne(cours || null);
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Aucun cours spécifique</option>
                      {coursDisponibles
                        .filter((c: any) => 
                          c.tuteur_id?.toString() === tuteurSelectionne.id?.toString() || 
                          c.tuteur?.id?.toString() === tuteurSelectionne.id?.toString()
                        )
                        .map((cours: any) => (
                          <option key={cours.id} value={cours.id?.toString()}>
                            {cours.titre} - {cours.matiere?.nom || 'Matière'} ({cours.prix?.toLocaleString() || '0'} CFA)
                          </option>
                        ))}
                    </select>
                    {coursSelectionne && (
                      <p className="mt-2 text-sm text-gray-600">
                        Prix du cours: <span className="font-semibold">{coursSelectionne.prix?.toLocaleString() || '0'} CFA</span>
                        {coursSelectionne.duree_minutes && (
                          <span className="ml-2">({coursSelectionne.duree_minutes} min)</span>
                        )}
                      </p>
                    )}
                  </div>
                )}

                {/* Date et heure */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date *
                    </label>
                    <input
                      type="date"
                      value={dateReservationPersonnalisee}
                      onChange={(e) => setDateReservationPersonnalisee(e.target.value)}
                      min={format(new Date(), 'yyyy-MM-dd')}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Heure *
                    </label>
                    <input
                      type="time"
                      value={heureReservationPersonnalisee}
                      onChange={(e) => setHeureReservationPersonnalisee(e.target.value)}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Durée */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Durée (minutes) *
                  </label>
                  <select
                    value={dureeReservationPersonnalisee}
                    onChange={(e) => setDureeReservationPersonnalisee(parseInt(e.target.value))}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value={30}>30 minutes</option>
                    <option value={60}>60 minutes</option>
                    <option value={90}>90 minutes</option>
                    <option value={120}>120 minutes</option>
                  </select>
                </div>

                {/* Prix affiché */}
                {tuteurSelectionne && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Prix estimé</p>
                    <p className="text-lg font-bold text-blue-600">
                      {(() => {
                        let prixEstime = 5000;
                        if (coursSelectionne?.prix) {
                          const dureeHeures = dureeReservationPersonnalisee / 60;
                          prixEstime = parseFloat(coursSelectionne.prix.toString()) * dureeHeures;
                        } else if (tuteurSelectionne?.tarif_horaire_min) {
                          const dureeHeures = dureeReservationPersonnalisee / 60;
                          prixEstime = parseFloat(tuteurSelectionne.tarif_horaire_min.toString()) * dureeHeures;
                        }
                        return Math.round(prixEstime).toLocaleString();
                      })()} CFA
                      {coursSelectionne?.prix ? ' (Cours)' : ' (Tarif horaire tuteur)'}
                    </p>
                  </div>
                )}

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notes (optionnel)
                  </label>
                  <textarea
                    value={notesReservation}
                    onChange={(e) => setNotesReservation(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={3}
                    placeholder="Ajoutez des notes pour le tuteur..."
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setModalReservationPersonnalisee(false);
                    setTuteurSelectionne(null);
                    setCoursSelectionne(null);
                    setDateReservationPersonnalisee('');
                    setHeureReservationPersonnalisee('');
                    setDureeReservationPersonnalisee(60);
                    setNotesReservation('');
                    setErreur(null);
                  }}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Créer la Réservation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de réservation */}
      {modalReservation && creneauSelectionne && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Confirmer la Réservation
            </h3>
            
            <div className="space-y-4 mb-6">
              <div className="flex items-center space-x-3">
                <User className="text-gray-400" size={20} />
                <div>
                  <p className="font-medium text-gray-900">{creneauSelectionne.tuteurNom}</p>
                  <p className="text-sm text-gray-600">{creneauSelectionne.tuteurMatiere}</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <Calendar className="text-gray-400" size={20} />
                <div>
                  <p className="font-medium text-gray-900">
                    {format(creneauSelectionne.date, 'EEEE dd MMMM yyyy', { locale: fr })}
                  </p>
                  <p className="text-sm text-gray-600">
                    {creneauSelectionne.heureDebut} - {creneauSelectionne.heureFin}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <AlertCircle className="text-gray-400" size={20} />
                <div>
                  <p className="font-medium text-gray-900">Prix: {creneauSelectionne.prix.toLocaleString()} CFA</p>
                  <p className="text-sm text-gray-600">Type: {creneauSelectionne.type}</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes (optionnel)
                </label>
                <textarea
                  value={notesReservation}
                  onChange={(e) => setNotesReservation(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="Ajoutez des notes pour le tuteur..."
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setModalReservation(false)}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={gererReservation}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Confirmer la Réservation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SystemeReservation;