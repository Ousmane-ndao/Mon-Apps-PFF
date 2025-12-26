import React, { useState, useEffect } from 'react';
import { Calendar, Users, BookOpen, TrendingUp, Clock, Star, DollarSign, MessageSquare, Loader2 } from 'lucide-react';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import { sessionsAPI, tuteursAPI } from '../../lib/api';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface TableauBordTuteurProps {
  onNavigation?: (onglet: string) => void;
}

const TableauBordTuteur: React.FC<TableauBordTuteurProps> = ({ onNavigation }) => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [chargement, setChargement] = useState(true);
  const [statistiques, setStatistiques] = useState({
    sessionsAujourdhui: 0,
    elevesActifs: 0,
    revenusMois: 0,
    evaluationMoyenne: 0,
    prochaineSession: null as any,
    sessionsRecentes: [] as any[]
  });

  useEffect(() => {
    chargerDonnees();
  }, []);

  const naviguerVers = (onglet: string) => {
    if (onNavigation) {
      onNavigation(onglet);
    } else {
      // Fallback : utiliser window.location ou un événement personnalisé
      window.dispatchEvent(new CustomEvent('navigation', { detail: { onglet } }));
    }
  };

  const chargerDonnees = async () => {
    try {
      setChargement(true);

      // Charger les statistiques
      const [statsResponse, sessionsAujourdhuiResponse, prochaineResponse, recentesResponse] = await Promise.all([
        sessionsAPI.statistics(),
        sessionsAPI.list({ 
          statut: 'programmee',
          date_debut: new Date().toISOString().split('T')[0],
          date_fin: new Date().toISOString().split('T')[0]
        }),
        sessionsAPI.list({ statut: 'programmee', limite: 1 }),
        sessionsAPI.recentes()
      ]);

      const stats = statsResponse.statistiques || {};
      const sessionsAujourdhui = sessionsAujourdhuiResponse.sessions?.data || sessionsAujourdhuiResponse.sessions || [];
      const prochaines = prochaineResponse.sessions?.data || prochaineResponse.sessions || [];
      const recentes = recentesResponse.sessions?.data || recentesResponse.sessions || [];

      // Formater les sessions récentes
      const sessionsRecentesFormatees = recentes.map((s: any) => ({
        id: s.id,
        eleve: s.eleve?.user ? `${s.eleve.user.prenom} ${s.eleve.user.nom}` : 'Élève',
        matiere: s.cours?.matiere?.nom || 'Matière',
        date: format(new Date(s.date_heure_debut), 'dd/MM/yyyy', { locale: fr }),
        note: s.evaluation?.note_globale || 0
      }));

      // Formater la prochaine session
      const prochaineSession = prochaines.length > 0 ? {
        id: prochaines[0].id,
        eleve: prochaines[0].eleve?.user ? `${prochaines[0].eleve.user.prenom} ${prochaines[0].eleve.user.nom}` : 'Élève',
        matiere: prochaines[0].cours?.matiere?.nom || 'Matière',
        heure: format(new Date(prochaines[0].date_heure_debut), 'HH:mm', { locale: fr }),
        duree: `${Math.round(prochaines[0].duree_minutes / 60)}h${prochaines[0].duree_minutes % 60}`
      } : null;

      setStatistiques({
        sessionsAujourdhui: sessionsAujourdhui.length,
        elevesActifs: stats.eleves_uniques || 0,
        revenusMois: stats.revenus_mois || 0,
        evaluationMoyenne: stats.evaluation_moyenne || 0,
        prochaineSession,
        sessionsRecentes: sessionsRecentesFormatees
      });

    } catch (error: any) {
      console.error('Erreur lors du chargement des statistiques:', error);
    } finally {
      setChargement(false);
    }
  };

  const CarteStatistique = ({ titre, valeur, icone: Icone, couleur, sousTexte }: any) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{titre}</p>
          <p className={`text-2xl font-bold ${couleur}`}>{valeur}</p>
          {sousTexte && <p className="text-xs text-gray-500 mt-1">{sousTexte}</p>}
        </div>
        <div className={`p-2 rounded-full ${couleur === 'text-blue-600' ? 'bg-blue-50' : 
          couleur === 'text-green-600' ? 'bg-green-50' : 
          couleur === 'text-orange-600' ? 'bg-orange-50' : 'bg-purple-50'}`}>
          <Icone size={20} className={couleur} />
        </div>
      </div>
    </div>
  );

  if (chargement) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-blue-600" size={48} />
        <span className="ml-3 text-gray-600">Chargement des statistiques...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Message de bienvenue */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-100 rounded-xl p-3 sm:p-4 border border-blue-200">
        <h1 className="text-lg sm:text-xl font-bold text-gray-900 mb-1">
          Bonjour {utilisateurConnecte?.prenom} ! 👋
        </h1>
        <p className="text-xs sm:text-sm text-gray-600">
          Vous avez {statistiques.sessionsAujourdhui} session{statistiques.sessionsAujourdhui > 1 ? 's' : ''} programmée{statistiques.sessionsAujourdhui > 1 ? 's' : ''} aujourd'hui. 
          Bonne journée d'enseignement !
        </p>
      </div>

      {/* Statistiques principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <CarteStatistique
          titre="Sessions Aujourd'hui"
          valeur={statistiques.sessionsAujourdhui}
          icone={Calendar}
          couleur="text-blue-600"
        />
        <CarteStatistique
          titre="Élèves Actifs"
          valeur={statistiques.elevesActifs}
          icone={Users}
          couleur="text-green-600"
        />
        <CarteStatistique
          titre="Revenus ce Mois"
          valeur={`${(statistiques.revenusMois / 1000).toFixed(0)}k CFA`}
          icone={DollarSign}
          couleur="text-orange-600"
          sousTexte="+12% vs mois dernier"
        />
        <CarteStatistique
          titre="Évaluation Moyenne"
          valeur={statistiques.evaluationMoyenne > 0 ? `${statistiques.evaluationMoyenne.toFixed(1)}/5` : 'N/A'}
          icone={Star}
          couleur="text-purple-600"
          sousTexte={statistiques.evaluationMoyenne > 0 ? "Note moyenne" : "Pas encore d'évaluation"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        {/* Prochaine session */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-semibold text-gray-900 flex items-center">
              <Clock className="mr-2 text-blue-600" size={18} />
              Prochaine Session
            </h3>
          </div>
          
          {statistiques.prochaineSession ? (
            <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-gray-900">{statistiques.prochaineSession.eleve}</p>
                  <p className="text-sm text-gray-600">{statistiques.prochaineSession.matiere}</p>
                  <p className="text-sm font-medium text-blue-600">
                    {statistiques.prochaineSession.heure} - {statistiques.prochaineSession.duree}
                  </p>
                </div>
                <button 
                  onClick={() => {
                    if (statistiques.prochaineSession?.lienVideo) {
                      window.open(statistiques.prochaineSession.lienVideo, '_blank');
                    } else {
                      naviguerVers('planning');
                    }
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:scale-95 transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Rejoindre
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 text-center text-gray-500">
              Aucune session programmée
            </div>
          )}
        </div>

        {/* Sessions récentes */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center">
            <BookOpen className="mr-2 text-green-600" size={18} />
            Sessions Récentes
          </h3>
          
          <div className="space-y-2">
            {statistiques.sessionsRecentes.length > 0 ? (
              statistiques.sessionsRecentes.map((session) => (
                <div key={session.id} className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{session.eleve}</p>
                    <p className="text-sm text-gray-600">{session.matiere}</p>
                    <p className="text-xs text-gray-500">{session.date}</p>
                  </div>
                  {session.note > 0 && (
                    <div className="flex items-center space-x-1">
                      <Star className="text-yellow-400" size={16} fill="currentColor" />
                      <span className="text-sm font-medium">{session.note.toFixed(1)}</span>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center py-4 text-gray-500 text-sm">
                Aucune session récente
              </div>
            )}
          </div>
          
          <button 
            onClick={() => naviguerVers('toutes-sessions')}
            className="w-full mt-3 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 active:scale-98 transition-all duration-200"
          >
            Voir Toutes les Sessions
          </button>
        </div>
      </div>

      {/* Actions rapides */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <h3 className="text-base font-semibold text-gray-900 mb-3">Actions Rapides</h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <button 
            onClick={() => naviguerVers('planning')}
            className="flex items-center space-x-2.5 p-3 border border-gray-300 rounded-lg hover:bg-blue-50 hover:border-blue-300 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md group"
          >
            <div className="p-1.5 bg-blue-50 rounded-lg group-hover:bg-blue-100 transition-colors">
              <Calendar className="text-blue-600" size={20} />
            </div>
            <div className="text-left">
              <p className="text-sm font-medium text-gray-900 group-hover:text-blue-700">Programmer une Session</p>
              <p className="text-xs text-gray-600">Ajouter un nouveau cours</p>
            </div>
          </button>
          
          <button 
            onClick={() => naviguerVers('messages')}
            className="flex items-center space-x-2.5 p-3 border border-gray-300 rounded-lg hover:bg-green-50 hover:border-green-300 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md group"
          >
            <div className="p-1.5 bg-green-50 rounded-lg group-hover:bg-green-100 transition-colors">
              <MessageSquare className="text-green-600" size={20} />
            </div>
            <div className="text-left">
              <p className="text-sm font-medium text-gray-900 group-hover:text-green-700">Messages</p>
              <p className="text-xs text-gray-600">Contacter vos élèves</p>
            </div>
          </button>
          
          <button 
            onClick={() => naviguerVers('statistiques')}
            className="flex items-center space-x-2.5 p-3 border border-gray-300 rounded-lg hover:bg-orange-50 hover:border-orange-300 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md group"
          >
            <div className="p-1.5 bg-orange-50 rounded-lg group-hover:bg-orange-100 transition-colors">
              <TrendingUp className="text-orange-600" size={20} />
            </div>
            <div className="text-left">
              <p className="text-sm font-medium text-gray-900 group-hover:text-orange-700">Statistiques</p>
              <p className="text-xs text-gray-600">Voir vos performances</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default TableauBordTuteur;