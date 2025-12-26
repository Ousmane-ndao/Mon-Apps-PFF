import React, { useState, useEffect } from 'react';
import { Calendar, BookOpen, Star, Clock, Search, TrendingUp, Loader2 } from 'lucide-react';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import { sessionsAPI, evaluationsAPI, tuteursAPI, reservationsAPI } from '../../lib/api';
import { format, isToday, isPast, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

interface TableauBordEleveProps {
  onNavigation?: (onglet: string) => void;
}

const TableauBordEleve: React.FC<TableauBordEleveProps> = ({ onNavigation }) => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  
  const [statistiques, setStatistiques] = useState({
    sessionsTotal: 0,
    heuresApprentissage: 0,
    matieresFavorites: [] as string[],
    progressionMoyenne: 0,
    prochaineSession: null as any,
    sessionsRecentes: [] as any[],
    tuteursRecommandes: [] as any[]
  });

  const naviguerVers = (onglet: string, params?: any) => {
    if (onNavigation) {
      onNavigation(onglet);
    } else {
      window.dispatchEvent(new CustomEvent('navigation', { detail: { onglet, ...params } }));
    }
  };

  useEffect(() => {
    chargerDonnees();
  }, []);

  const chargerDonnees = async () => {
    try {
      setChargement(true);
      setErreur(null);

      // Charger les sessions de l'élève (sans filtre eleve_id car le backend le gère automatiquement)
      const [sessionsResponse, evaluationsResponse, reservationsResponse, tuteursResponse] = await Promise.all([
        sessionsAPI.list(),
        evaluationsAPI.list(),
        reservationsAPI.list(),
        tuteursAPI.list({ limite: 3 })
      ]);

      const sessions = sessionsResponse.sessions?.data || sessionsResponse.sessions || [];
      const evaluations = evaluationsResponse.evaluations || [];
      const reservations = reservationsResponse.reservations || [];
      const tuteursRecommandes = tuteursResponse.tuteurs?.data?.slice(0, 3) || tuteursResponse.tuteurs?.slice(0, 3) || [];

      // Sessions terminées
      const sessionsTerminees = sessions.filter((s: any) => s.statut === 'terminee');
      
      // Sessions à venir
      const sessionsAVenir = sessions
        .filter((s: any) => s.statut === 'programmee' && !isPast(parseISO(s.date_heure_debut)))
        .sort((a: any, b: any) => 
          new Date(a.date_heure_debut).getTime() - new Date(b.date_heure_debut).getTime()
        );

      // Calculer les statistiques
      const heuresTotal = sessionsTerminees.reduce((acc: number, s: any) => 
        acc + (parseFloat(s.duree_minutes || 0) / 60), 0
      );

      // Matières favorites (depuis les sessions terminées)
      const matieresMap = new Map<string, number>();
      sessionsTerminees.forEach((s: any) => {
        const matiere = s.cours?.matiere?.nom || s.matiere || 'Autre';
        matieresMap.set(matiere, (matieresMap.get(matiere) || 0) + 1);
      });
      const matieresFavorites = Array.from(matieresMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(m => m[0]);

      // Progression moyenne (depuis les évaluations) - note_globale est sur 10
      const progressionMoyenne = evaluations.length > 0
        ? evaluations.reduce((acc: number, e: any) => acc + (parseFloat(e.note_globale || 0) / 10 * 100), 0) / evaluations.length
        : 0;

      // Prochaine session
      const prochaineSession = sessionsAVenir.length > 0 ? sessionsAVenir[0] : null;

      // Sessions récentes avec évaluations
      const sessionsRecentes = sessionsTerminees
        .slice(-3)
        .reverse()
        .map((session: any) => {
          const evaluation = evaluations.find((e: any) => e.session_id === session.id);
          const progression = evaluation ? (parseFloat(evaluation.note_globale || 0) / 10 * 100) : 0;
          return {
            id: session.id,
            tuteur: session.tuteur?.user?.prenom + ' ' + session.tuteur?.user?.nom || 'Tuteur',
            matiere: session.cours?.matiere?.nom || session.matiere || 'Autre',
            date: session.date_heure_debut,
            note: evaluation ? parseFloat(evaluation.note_globale || 0) / 2 : 0, // Convertir /10 en /5
            progression: progression
          };
        });

      // Formater les tuteurs recommandés
      const tuteursFormates = tuteursRecommandes.map((t: any) => {
        const specialites = t.specialites?.map((s: any) => s.nom || s) || [];
        const tarifMoyen = t.tarif_horaire_min 
          ? (parseFloat(t.tarif_horaire_min) + parseFloat(t.tarif_horaire_max || t.tarif_horaire_min)) / 2
          : 5000;
        
        return {
          id: t.id,
          nom: (t.user?.prenom || '') + ' ' + (t.user?.nom || ''),
          matiere: specialites[0] || 'Général',
          note: parseFloat(t.evaluation_moyenne || 0),
          prix: `${Math.round(tarifMoyen).toLocaleString()} CFA/h`
        };
      });

      setStatistiques({
        sessionsTotal: sessionsTerminees.length,
        heuresApprentissage: Math.round(heuresTotal),
        matieresFavorites: matieresFavorites,
        progressionMoyenne: Math.round(progressionMoyenne),
        prochaineSession: prochaineSession,
        sessionsRecentes: sessionsRecentes,
        tuteursRecommandes: tuteursFormates
      });

    } catch (error: any) {
      console.error('Erreur lors du chargement des données:', error);
      
      // Messages d'erreur plus clairs
      let messageErreur = 'Erreur lors du chargement des données';
      if (error.message) {
        if (error.message.includes('Session expirée')) {
          messageErreur = 'Votre session a expiré. Veuillez vous reconnecter.';
        } else if (error.message.includes('Profil')) {
          messageErreur = 'Votre profil élève est incomplet. Veuillez contacter l\'administrateur.';
        } else if (error.message.includes('réseau') || error.message.includes('fetch')) {
          messageErreur = 'Impossible de se connecter au serveur. Vérifiez que le backend est démarré.';
        } else {
          messageErreur = error.message;
        }
      }
      
      setErreur(messageErreur);
    } finally {
      setChargement(false);
    }
  };

  if (chargement) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center space-x-3">
          <Loader2 className="animate-spin text-blue-600" size={32} />
          <span className="text-gray-600">Chargement du tableau de bord...</span>
        </div>
      </div>
    );
  }

  const CarteStatistique = ({ titre, valeur, icone: Icone, couleur, sousTexte }: any) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{titre}</p>
          <p className={`text-2xl font-bold ${couleur}`}>{valeur}</p>
          {sousTexte && <p className="text-xs text-gray-500 mt-1">{sousTexte}</p>}
        </div>
        <div className={`p-3 rounded-full ${couleur === 'text-blue-600' ? 'bg-blue-50' : 
          couleur === 'text-green-600' ? 'bg-green-50' : 
          couleur === 'text-orange-600' ? 'bg-orange-50' : 'bg-purple-50'}`}>
          <Icone size={24} className={couleur} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Message d'erreur */}
      {erreur && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {erreur}
        </div>
      )}

      {/* Message de bienvenue */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-100 rounded-xl p-3 sm:p-4 border border-green-200">
        <h1 className="text-lg sm:text-xl font-bold text-gray-900 mb-1">
          Salut {utilisateurConnecte?.prenom} ! 🎓
        </h1>
        <p className="text-xs sm:text-sm text-gray-600">
          {statistiques.prochaineSession 
            ? `Continuez votre parcours d'apprentissage. Vous avez une session de ${statistiques.prochaineSession.cours?.matiere?.nom || 'tutorat'} programmée ${isToday(parseISO(statistiques.prochaineSession.date_heure_debut)) ? 'aujourd\'hui' : 'bientôt'} !`
            : 'Continuez votre parcours d\'apprentissage. Réservez votre première session !'}
        </p>
      </div>

      {/* Statistiques principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
        <CarteStatistique
          titre="Sessions Totales"
          valeur={statistiques.sessionsTotal}
          icone={BookOpen}
          couleur="text-blue-600"
        />
        <CarteStatistique
          titre="Heures d'Apprentissage"
          valeur={`${statistiques.heuresApprentissage}h`}
          icone={Clock}
          couleur="text-green-600"
        />
        <CarteStatistique
          titre="Matières Favorites"
          valeur={statistiques.matieresFavorites.length}
          icone={Star}
          couleur="text-orange-600"
          sousTexte={statistiques.matieresFavorites.join(', ')}
        />
        <CarteStatistique
          titre="Progression Moyenne"
          valeur={`${statistiques.progressionMoyenne}%`}
          icone={TrendingUp}
          couleur="text-purple-600"
          sousTexte={statistiques.progressionMoyenne > 0 ? "En amélioration !" : "Commencer à évaluer"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Prochaine session */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <Calendar className="mr-2 text-blue-600" size={20} />
              Prochaine Session
            </h3>
          </div>
          
          {statistiques.prochaineSession ? (
            <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-gray-900">
                    {statistiques.prochaineSession.tuteur?.user?.prenom} {statistiques.prochaineSession.tuteur?.user?.nom}
                  </p>
                  <p className="text-sm text-gray-600">
                    {statistiques.prochaineSession.cours?.matiere?.nom || 'Tutorat'}
                  </p>
                  <p className="text-sm font-medium text-blue-600">
                    {isToday(parseISO(statistiques.prochaineSession.date_heure_debut)) 
                      ? 'Aujourd\'hui' 
                      : format(parseISO(statistiques.prochaineSession.date_heure_debut), 'dd MMMM', { locale: fr })}
                    {' - '}
                    {format(parseISO(statistiques.prochaineSession.date_heure_debut), 'HH:mm', { locale: fr })}
                  </p>
                  <p className="text-xs text-gray-500">
                    {(() => {
                      const duree = statistiques.prochaineSession.duree_minutes || 60;
                      const heures = Math.floor(duree / 60);
                      const minutes = duree % 60;
                      return heures > 0 
                        ? `${heures}h${minutes > 0 ? minutes + 'min' : ''}` 
                        : `${minutes}min`;
                    })()}
                  </p>
                </div>
                <button 
                  onClick={() => naviguerVers('toutes-sessions')}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Voir
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 text-center text-gray-500">
              Aucune session programmée. Réservez votre première session !
            </div>
          )}
        </div>

        {/* Progression récente */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <TrendingUp className="mr-2 text-green-600" size={20} />
            Progression Récente
          </h3>
          
          <div className="space-y-3">
            {statistiques.sessionsRecentes.length > 0 ? (
              statistiques.sessionsRecentes.map((session) => (
                <div key={session.id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-medium text-gray-900">{session.tuteur}</p>
                      <p className="text-sm text-gray-600">{session.matiere}</p>
                    </div>
                    {session.note > 0 && (
                      <div className="flex items-center space-x-1">
                        <Star className="text-yellow-400" size={14} fill="currentColor" />
                        <span className="text-sm">{session.note.toFixed(1)}</span>
                      </div>
                    )}
                  </div>
                  {session.progression > 0 && (
                    <>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-500 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${session.progression}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {session.progression.toFixed(0)}% - {format(parseISO(session.date), 'dd/MM/yyyy', { locale: fr })}
                      </p>
                    </>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center py-4 text-gray-500 text-sm">
                Aucune session récente avec évaluation
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tuteurs recommandés */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <Search className="mr-2 text-orange-600" size={20} />
            Tuteurs Recommandés
          </h3>
          <button 
            onClick={() => naviguerVers('recherche-tuteurs')}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium active:scale-98 transition-all duration-200"
          >
            Voir Plus
          </button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {statistiques.tuteursRecommandes.length > 0 ? (
            statistiques.tuteursRecommandes.map((tuteur) => (
              <div key={tuteur.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="h-12 w-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-semibold">
                      {tuteur.nom.split(' ').map((n: string) => n[0]).join('').toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{tuteur.nom}</p>
                    <p className="text-sm text-gray-600">{tuteur.matiere}</p>
                  </div>
                </div>
                
                <div className="flex items-center justify-between mb-3">
                  {tuteur.note > 0 && (
                    <div className="flex items-center space-x-1">
                      <Star className="text-yellow-400" size={16} fill="currentColor" />
                      <span className="text-sm font-medium">{tuteur.note.toFixed(1)}</span>
                    </div>
                  )}
                  <span className="text-sm font-semibold text-blue-600">{tuteur.prix}</span>
                </div>
                
                <button 
                  onClick={() => {
                    // Stocker l'ID du tuteur dans sessionStorage pour le passer à la page de réservation
                    sessionStorage.setItem('tuteurIdReservation', tuteur.id);
                    naviguerVers('reservations');
                  }}
                  className="w-full px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Réserver une Session
                </button>
              </div>
            ))
          ) : (
            <div className="col-span-3 text-center py-4 text-gray-500 text-sm">
              Aucun tuteur recommandé disponible pour le moment
            </div>
          )}
        </div>
      </div>

      {/* Actions rapides */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
        <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">Actions Rapides</h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          <button 
            onClick={() => naviguerVers('recherche-tuteurs')}
            className="flex items-center space-x-3 p-4 border border-gray-300 rounded-lg hover:bg-blue-50 hover:border-blue-300 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md group"
          >
            <Search className="text-blue-600 group-hover:text-blue-700" size={24} />
            <div className="text-left">
              <p className="font-medium text-gray-900 group-hover:text-blue-700">Trouver un Tuteur</p>
              <p className="text-sm text-gray-600">Parcourir les tuteurs disponibles</p>
            </div>
          </button>
          
          <button 
            onClick={() => naviguerVers('toutes-sessions')}
            className="flex items-center space-x-3 p-4 border border-gray-300 rounded-lg hover:bg-green-50 hover:border-green-300 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md group"
          >
            <Calendar className="text-green-600 group-hover:text-green-700" size={24} />
            <div className="text-left">
              <p className="font-medium text-gray-900 group-hover:text-green-700">Mon Planning</p>
              <p className="text-sm text-gray-600">Voir mes sessions</p>
            </div>
          </button>
          
          <button 
            onClick={() => naviguerVers('mes-cours')}
            className="flex items-center space-x-3 p-4 border border-gray-300 rounded-lg hover:bg-orange-50 hover:border-orange-300 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md group"
          >
            <BookOpen className="text-orange-600 group-hover:text-orange-700" size={24} />
            <div className="text-left">
              <p className="font-medium text-gray-900 group-hover:text-orange-700">Mes Cours</p>
              <p className="text-sm text-gray-600">Accéder aux ressources</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default TableauBordEleve;