import React, { useState, useEffect } from 'react';
import { Calendar, Clock, User, MapPin, Video, Check, X, AlertCircle, Loader2 } from 'lucide-react';
import { format, addDays, startOfWeek, addWeeks, isSameDay } from 'date-fns';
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
}

interface Reservation {
  id: string;
  tuteurId?: string;
  tuteurNom?: string;
  coursId?: string;
  coursNom?: string;
  matiereNom?: string;
  statut: 'en_attente' | 'confirmee' | 'annulee' | 'terminee';
  dateHeureSouhaitee: Date;
  prix?: number;
  notes?: string;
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

  useEffect(() => {
    chargerDonnees();
  }, [dateSelectionnee, filtreMatiere, filtreType]);

  const chargerDonnees = async () => {
    try {
      setChargement(true);
      setErreur(null);

      // Charger les matières
      const responseMatieres = await referencesAPI.matieres();
      const matieresRecues = responseMatieres.matieres || [];
      setMatieres(matieresRecues.map((m: any) => m.nom));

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
        notes: r.notes
      }));

      setReservations(reservationsAdaptees);

      // Créer un Set des créneaux déjà réservés pour exclusion
      const creneauxReserves = new Set(
        reservationsAdaptees
          .filter(r => r.statut !== 'annulee' && r.statut !== 'terminee')
          .map(r => {
            const dateR = r.dateHeureSouhaitee;
            return `${r.tuteurId}-${format(dateR, 'yyyy-MM-dd')}-${format(dateR, 'HH:mm')}`;
          })
      );

      // Charger UNIQUEMENT les sessions programmées disponibles (sans élève assigné)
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
      const creneaux: CreneauDisponible[] = sessionsDisponibles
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
            type: session.cours?.nombre_eleves && session.cours.nombre_eleves > 1 ? 'groupe' : 'individuel'
          };
        })
        .filter(c => {
          // Exclure les créneaux déjà réservés
          const cleCreneau = `${c.tuteurId}-${format(c.date, 'yyyy-MM-dd')}-${c.heureDebut}`;
          return !creneauxReserves.has(cleCreneau);
        })
        .filter(c => {
          // Filtrer par type si sélectionné
          if (filtreType !== 'tous') {
            return c.type === filtreType;
          }
          return true;
        });

      setCreneauxDisponibles(creneaux);

    } catch (error: any) {
      console.error('Erreur lors du chargement des données:', error);
      setErreur(error.message || 'Erreur lors du chargement des données');
    } finally {
      setChargement(false);
    }
  };



  const obtenirCreneauxJour = (date: Date) => {
    return creneauxDisponibles.filter(creneau => 
      creneau.date.toDateString() === date.toDateString() &&
      (filtreMatiere === 'tous' || creneau.tuteurMatiere === filtreMatiere) &&
      (filtreType === 'tous' || creneau.type === filtreType)
    );
  };

  const obtenirCouleurStatut = (statut: string) => {
    switch (statut) {
      case 'confirmee': return 'bg-green-100 text-green-800';
      case 'en_attente': return 'bg-yellow-100 text-yellow-800';
      case 'annulee': return 'bg-red-100 text-red-800';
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

      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center">
              <Calendar className="mr-3 text-blue-600" size={28} />
              Réserver une Session
            </h2>
            <p className="text-gray-600 mt-1">
              Trouvez et réservez des créneaux avec vos tuteurs préférés
            </p>
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

      {/* Calendrier des créneaux */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Créneaux Disponibles - Semaine du {format(startOfWeek(dateSelectionnee, { weekStartsOn: 1 }), 'dd MMMM yyyy', { locale: fr })}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
          {prochainsSeptJours.map((jour, index) => (
            <div key={index} className="min-h-[200px]">
              <div className="text-center mb-3 p-2 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium text-gray-600">
                  {format(jour, 'EEEE', { locale: fr })}
                </p>
                <p className="text-lg font-semibold text-gray-900">
                  {format(jour, 'dd')}
                </p>
              </div>

              <div className="space-y-2">
                {obtenirCreneauxJour(jour).map((creneau) => (
                  <div
                    key={creneau.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                      creneau.disponible 
                        ? 'border-blue-200 bg-blue-50 hover:bg-blue-100' 
                        : 'border-gray-200 bg-gray-50 opacity-50'
                    }`}
                    onClick={() => creneau.disponible && (setCreneauSelectionne(creneau), setModalReservation(true))}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-blue-800">
                        {creneau.heureDebut} - {creneau.heureFin}
                      </span>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        creneau.type === 'individuel' 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-orange-100 text-orange-700'
                      }`}>
                        {creneau.type}
                      </span>
                    </div>
                    
                    <p className="text-sm font-medium text-gray-900 mb-1">
                      {creneau.tuteurNom}
                    </p>
                    <p className="text-xs text-gray-600 mb-2">
                      {creneau.tuteurMatiere}
                    </p>
                    <p className="text-sm font-bold text-blue-600">
                      {creneau.prix.toLocaleString()} CFA
                    </p>
                  </div>
                ))}
                
                {obtenirCreneauxJour(jour).length === 0 && (
                  <div className="text-center py-4 text-gray-500">
                    <p className="text-sm">Aucun créneau</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mes réservations */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Mes Réservations ({reservations.length})
          </h3>
          <button
            onClick={chargerDonnees}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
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
              <div key={reservation.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                <div className="flex items-center space-x-4 flex-1">
                  <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg">
                    <Calendar className="text-blue-600" size={20} />
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <h4 className="font-medium text-gray-900">{reservation.tuteurNom || 'Tuteur'}</h4>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${obtenirCouleurStatut(reservation.statut)}`}>
                        {reservation.statut === 'en_attente' ? 'En attente' : 
                         reservation.statut === 'confirmee' ? 'Confirmée' : 
                         reservation.statut}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <div className="flex items-center space-x-1">
                        <MapPin size={14} />
                        <span>{reservation.matiereNom || reservation.coursNom || 'Matière'}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock size={14} />
                        <span>{format(reservation.dateHeureSouhaitee, 'dd/MM/yyyy à HH:mm', { locale: fr })}</span>
                      </div>
                      {reservation.prix && (
                        <div className="flex items-center space-x-1">
                          <span className="font-semibold text-blue-600">{reservation.prix.toLocaleString()} CFA</span>
                        </div>
                      )}
                    </div>
                    {reservation.notes && (
                      <p className="text-xs text-gray-500 mt-1 italic">{reservation.notes}</p>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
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
                </div>
              </div>
            ))
          )}
        </div>
      </div>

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