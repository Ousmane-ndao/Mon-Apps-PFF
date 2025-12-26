import React, { useState, useEffect } from 'react';
import { Star, MessageSquare, ThumbsUp, Filter, Search, Calendar, User, Loader2, X } from 'lucide-react';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import { evaluationsAPI, sessionsAPI, referencesAPI } from '../../lib/api';

interface Evaluation {
  id: string;
  eleve_nom: string;
  tuteur_nom: string;
  matiere: string;
  note_globale: number;
  note_pedagogie: number;
  note_ponctualite: number;
  note_clarte: number;
  note_patience: number;
  commentaire: string;
  date_evaluation: string;
  recommande: boolean;
  session_type: 'individuel' | 'groupe';
}

const SystemeEvaluation: React.FC = () => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [filtreNote, setFiltreNote] = useState<number | null>(null);
  const [filtreMatiere, setFiltreMatiere] = useState<string>('');
  const [rechercheTexte, setRechercheTexte] = useState<string>('');
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [matieres, setMatieres] = useState<string[]>([]);
  const [sessionsTerminees, setSessionsTerminees] = useState<any[]>([]);
  const [nouvelleEvaluation, setNouvelleEvaluation] = useState({
    session_id: '',
    critere_pedagogie: 5,
    critere_ponctualite: 5,
    critere_clarte: 5,
    critere_patience: 5,
    commentaire: '',
    est_visible: true
  });
  const [afficherFormulaire, setAfficherFormulaire] = useState(false);

  useEffect(() => {
    chargerDonnees();
  }, [filtreNote, filtreMatiere]);

  const chargerDonnees = async () => {
    try {
      setChargement(true);
      setErreur(null);

      // Charger les matières
      const responseMatieres = await referencesAPI.matieres();
      const matieresRecues = responseMatieres.matieres || [];
      setMatieres(matieresRecues.map((m: any) => m.nom));

      // Charger les évaluations
      const params: any = {};
      if (filtreNote) {
        params.note_min = filtreNote * 2; // Backend stocke sur 10
      }

      const responseEvaluations = await evaluationsAPI.list(params);
      const evaluationsRecues = responseEvaluations.evaluations?.data || responseEvaluations.evaluations || [];

      // Adapter les données de l'API au format du composant
      const evaluationsAdaptees: Evaluation[] = evaluationsRecues
        .filter((evaluationData: any) => evaluationData && evaluationData.id) // Filtrer les évaluations valides
        .map((evaluationData: any) => {
          const session = evaluationData.session || {};
          const tuteur = session.tuteur || {};
          const tuteurUser = tuteur.user || {};
          const eleveUser = evaluationData.evaluateur || {};
          
          // Convertir note_globale de /10 à /5, ou calculer à partir des critères si nécessaire
          let noteGlobale = parseFloat(evaluationData.note_globale);
          if (isNaN(noteGlobale) || noteGlobale === 0) {
            // Si note_globale n'est pas définie, calculer à partir des critères
            const criteres = [
              parseInt(evaluationData.critere_pedagogie) || 0,
              parseInt(evaluationData.critere_ponctualite) || 0,
              parseInt(evaluationData.critere_clarte) || 0,
              parseInt(evaluationData.critere_patience) || 0
            ];
            const moyenne = criteres.reduce((sum, val) => sum + val, 0) / criteres.length;
            noteGlobale = moyenne; // Déjà sur 5
          } else {
            noteGlobale = noteGlobale / 2; // Convertir de /10 à /5
          }
          
          // Arrondir à 1 décimale
          noteGlobale = Math.round(noteGlobale * 10) / 10;
          
          const notePedagogie = parseInt(evaluationData.critere_pedagogie) || 0;
          const notePonctualite = parseInt(evaluationData.critere_ponctualite) || 0;
          const noteClarte = parseInt(evaluationData.critere_clarte) || 0;
          const notePatience = parseInt(evaluationData.critere_patience) || 0;
          
          return {
            id: evaluationData.id.toString(),
            eleve_nom: eleveUser.prenom && eleveUser.nom 
              ? `${eleveUser.prenom} ${eleveUser.nom}`.trim()
              : eleveUser.prenom || eleveUser.nom || eleveUser.email || 'Élève',
            tuteur_nom: tuteurUser.prenom && tuteurUser.nom
              ? `${tuteurUser.prenom} ${tuteurUser.nom}`.trim()
              : tuteurUser.prenom || tuteurUser.nom || tuteurUser.email || 'Tuteur',
            matiere: session.cours?.matiere?.nom || session.matiere?.nom || 'Matière',
            note_globale: noteGlobale,
            note_pedagogie: Math.max(0, Math.min(5, notePedagogie)), // S'assurer que c'est entre 0 et 5
            note_ponctualite: Math.max(0, Math.min(5, notePonctualite)),
            note_clarte: Math.max(0, Math.min(5, noteClarte)),
            note_patience: Math.max(0, Math.min(5, notePatience)),
            commentaire: evaluationData.commentaire || '',
            date_evaluation: evaluationData.created_at || evaluationData.date_evaluation || new Date().toISOString(),
            recommande: evaluationData.est_visible !== false && evaluationData.est_visible !== 0,
            session_type: (session.cours?.nombre_eleves && session.cours.nombre_eleves > 1) ? 'groupe' : 'individuel'
          };
        });

      // Filtrer par matière si sélectionnée
      let evaluationsFiltrees = evaluationsAdaptees;
      if (filtreMatiere) {
        evaluationsFiltrees = evaluationsAdaptees.filter(e => e.matiere === filtreMatiere);
      }

      setEvaluations(evaluationsFiltrees);

      // Charger les sessions terminées pour le formulaire de création (si élève)
      if (utilisateurConnecte?.role === 'eleve') {
        const responseSessions = await sessionsAPI.list({ statut: 'terminee' });
        const sessions = responseSessions.sessions?.data || responseSessions.sessions || [];
        
        // Filtrer les sessions qui ont déjà été évaluées
        // Créer un Set des IDs de sessions déjà évaluées
        const sessionsDejaEvaluees = new Set(
          evaluationsRecues
            .map((evaluation: any) => evaluation.session_id?.toString())
            .filter((id: string | undefined) => id !== undefined)
        );
        
        // Garder seulement les sessions non évaluées
        const sessionsNonEvaluees = sessions.filter((session: any) => {
          const sessionId = session.id?.toString();
          return sessionId && !sessionsDejaEvaluees.has(sessionId);
        });
        
        setSessionsTerminees(sessionsNonEvaluees);
      }

    } catch (error: any) {
      console.error('Erreur lors du chargement des évaluations:', error);
      setErreur(error.message || 'Erreur lors du chargement des évaluations');
    } finally {
      setChargement(false);
    }
  };

  const evaluationsFiltrees = evaluations.filter(evaluation => {
    if (!evaluation || !evaluation.id) return false;
    
    const recherche = rechercheTexte.toLowerCase().trim();
    if (!recherche) return true;
    
    const correspondRecherche = 
      (evaluation.tuteur_nom?.toLowerCase().includes(recherche) || false) ||
      (evaluation.matiere?.toLowerCase().includes(recherche) || false) ||
      (evaluation.commentaire?.toLowerCase().includes(recherche) || false) ||
      (evaluation.eleve_nom?.toLowerCase().includes(recherche) || false);
    
    return correspondRecherche;
  });
  
  // Calculer la moyenne globale à partir des données réelles
  const moyenneGlobale = evaluations.length > 0 
    ? (evaluations.reduce((sum, evaluation) => {
        const note = parseFloat(evaluation.note_globale.toString()) || 0;
        return sum + note;
      }, 0) / evaluations.length).toFixed(1)
    : '0';

  const renderStars = (note: number) => {
    // S'assurer que la note est un nombre valide entre 0 et 5
    const noteValide = Math.max(0, Math.min(5, parseFloat(note.toString()) || 0));
    const noteEntiere = Math.floor(noteValide);
    const hasHalfStar = noteValide - noteEntiere >= 0.5;
    
    return Array.from({ length: 5 }, (_, i) => {
      let starClass = 'text-gray-300';
      if (i < noteEntiere) {
        starClass = 'text-yellow-400 fill-current';
      } else if (i === noteEntiere && hasHalfStar) {
        starClass = 'text-yellow-400 fill-current opacity-50';
      }
      
      return (
        <Star
          key={i}
          className={`w-4 h-4 ${starClass}`}
        />
      );
    });
  };

  const handleSoumettreEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      // Calculer la note globale (moyenne des critères sur 10 comme dans le backend)
      const moyenne = (
        nouvelleEvaluation.critere_pedagogie +
        nouvelleEvaluation.critere_ponctualite +
        nouvelleEvaluation.critere_clarte +
        nouvelleEvaluation.critere_patience
      ) / 4;
      const noteGlobale = Math.round(moyenne * 2 * 10) / 10; // Sur 10 (critères sur 5, donc * 2)

      await evaluationsAPI.create({
        session_id: parseInt(nouvelleEvaluation.session_id),
        note_globale: noteGlobale,
        critere_pedagogie: nouvelleEvaluation.critere_pedagogie,
        critere_ponctualite: nouvelleEvaluation.critere_ponctualite,
        critere_clarte: nouvelleEvaluation.critere_clarte,
        critere_patience: nouvelleEvaluation.critere_patience,
        commentaire: nouvelleEvaluation.commentaire,
        est_visible: nouvelleEvaluation.est_visible
      });

      setAfficherFormulaire(false);
      // Reset du formulaire
      setNouvelleEvaluation({
        session_id: '',
        critere_pedagogie: 5,
        critere_ponctualite: 5,
        critere_clarte: 5,
        critere_patience: 5,
        commentaire: '',
        est_visible: true
      });
      
      // Recharger les données
      chargerDonnees();
    } catch (error: any) {
      console.error('Erreur lors de la création de l\'évaluation:', error);
      setErreur(error.message || 'Erreur lors de la création de l\'évaluation');
    }
  };

  if (chargement) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-blue-600" size={48} />
        <span className="ml-3 text-gray-600">Chargement des évaluations...</span>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {erreur && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {erreur}
        </div>
      )}

      {/* En-tête */}
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Système d'Évaluation</h1>
          <p className="text-sm sm:text-base text-gray-600">
            {utilisateurConnecte?.role === 'eleve' 
              ? 'Consultez et évaluez vos tuteurs'
              : utilisateurConnecte?.role === 'tuteur'
              ? 'Consultez les évaluations de vos sessions'
              : 'Consultez toutes les évaluations'}
          </p>
        </div>
        {utilisateurConnecte?.role === 'eleve' && (
          <button
            onClick={() => setAfficherFormulaire(true)}
            className="w-full sm:w-auto flex items-center justify-center space-x-2 px-4 sm:px-6 py-2 sm:py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm hover:shadow-md text-sm sm:text-base"
          >
            <Star className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Nouvelle Évaluation</span>
          </button>
        )}
      </div>

      {/* Statistiques rapides - Calculées à partir des données réelles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
        <div className="bg-white p-6 sm:p-7 rounded-lg shadow-sm border min-h-[140px] flex flex-col">
          <div className="flex items-start mb-4">
            <Star className="w-6 h-6 sm:w-7 sm:h-7 text-yellow-500 mr-3 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-medium text-gray-600 leading-tight flex-1">
              Note Moyenne
            </p>
          </div>
          <p className="text-3xl sm:text-4xl font-bold text-gray-900 mt-auto">
            {evaluations.length > 0 ? moyenneGlobale : '0.0'}/5
          </p>
        </div>
        <div className="bg-white p-6 sm:p-7 rounded-lg shadow-sm border min-h-[140px] flex flex-col">
          <div className="flex items-start mb-4">
            <MessageSquare className="w-6 h-6 sm:w-7 sm:h-7 text-blue-500 mr-3 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-medium text-gray-600 leading-tight flex-1">
              Total<br className="block" />Évaluations
            </p>
          </div>
          <p className="text-3xl sm:text-4xl font-bold text-gray-900 mt-auto">{evaluations.length}</p>
        </div>
        <div className="bg-white p-6 sm:p-7 rounded-lg shadow-sm border min-h-[140px] flex flex-col">
          <div className="flex items-start mb-4">
            <ThumbsUp className="w-6 h-6 sm:w-7 sm:h-7 text-green-500 mr-3 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-medium text-gray-600 leading-tight flex-1">
              Recommand-<br className="block" />ations
            </p>
          </div>
          <p className="text-3xl sm:text-4xl font-bold text-gray-900 mt-auto">
            {evaluations.filter(e => e && e.recommande).length}
          </p>
        </div>
        <div className="bg-white p-6 sm:p-7 rounded-lg shadow-sm border min-h-[140px] flex flex-col">
          <div className="flex items-start mb-4">
            <User className="w-6 h-6 sm:w-7 sm:h-7 text-purple-500 mr-3 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-medium text-gray-600 leading-tight flex-1">
              Tuteurs<br className="block" />Évalués
            </p>
          </div>
          <p className="text-3xl sm:text-4xl font-bold text-gray-900 mt-auto">
            {evaluations.length > 0 
              ? new Set(evaluations.filter(e => e && e.tuteur_nom).map(e => e.tuteur_nom)).size
              : 0}
          </p>
        </div>
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white p-6 rounded-lg shadow-sm border mb-8">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Rechercher par tuteur, matière ou commentaire..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={rechercheTexte}
                onChange={(e) => setRechercheTexte(e.target.value)}
              />
            </div>
          </div>
          <select
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            value={filtreMatiere}
            onChange={(e) => setFiltreMatiere(e.target.value)}
          >
            <option value="">Toutes les matières</option>
            {matieres.map(matiere => (
              <option key={matiere} value={matiere}>{matiere}</option>
            ))}
          </select>
          <select
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            value={filtreNote || ''}
            onChange={(e) => setFiltreNote(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">Toutes les notes</option>
            <option value="4.5">4.5+ étoiles</option>
            <option value="4">4+ étoiles</option>
            <option value="3">3+ étoiles</option>
          </select>
        </div>
      </div>

      {/* Message d'information pour les élèves sans sessions terminées */}
      {utilisateurConnecte?.role === 'eleve' && sessionsTerminees.length === 0 && !chargement && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-start">
            <Calendar className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-medium text-blue-900 mb-1">
                Comment créer une évaluation ?
              </h3>
              <p className="text-sm text-blue-700 mb-2">
                Pour créer une évaluation, vous devez d'abord terminer une session avec un tuteur.
              </p>
              <ul className="text-sm text-blue-600 list-disc list-inside space-y-1">
                <li>Participez à une session avec un tuteur</li>
                <li>Une fois la session terminée, elle apparaîtra dans la liste des sessions à évaluer</li>
                <li>Cliquez sur "Nouvelle Évaluation" en haut à droite pour commencer</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Liste des évaluations */}
      <div className="space-y-6">
        {evaluationsFiltrees.map((evaluation) => (
          <div key={evaluation.id} className="bg-white p-6 sm:p-8 rounded-lg shadow-sm border">
            <div className="flex justify-between items-start mb-5">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-3 flex-wrap">
                  <h3 className="text-lg sm:text-xl font-semibold text-gray-900 break-words">{evaluation.tuteur_nom}</h3>
                  <span className="px-3 py-1.5 bg-blue-100 text-blue-800 text-sm font-medium rounded-full whitespace-nowrap flex-shrink-0">
                    {evaluation.matiere}
                  </span>
                  <span className={`px-3 py-1.5 text-sm font-medium rounded-full whitespace-nowrap flex-shrink-0 ${
                    evaluation.session_type === 'individuel' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-purple-100 text-purple-800'
                  }`}>
                    {evaluation.session_type === 'individuel' ? 'Cours individuel' : 'Cours en groupe'}
                  </span>
                </div>
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <div className="flex items-center gap-1">
                    <div className="flex">{renderStars(evaluation.note_globale)}</div>
                    <span className="text-sm font-medium text-gray-700">
                      {parseFloat(evaluation.note_globale.toString()).toFixed(1)}/5
                    </span>
                  </div>
                  {evaluation.recommande && (
                    <span className="flex items-center text-green-600 text-sm">
                      <ThumbsUp className="w-4 h-4 mr-1" />
                      Recommandé
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-600 mb-2">Par {evaluation.eleve_nom}</p>
              </div>
              <div className="text-right">
                <div className="flex items-center text-gray-500 text-sm">
                  <Calendar className="w-4 h-4 mr-1" />
                  {new Date(evaluation.date_evaluation).toLocaleDateString('fr-FR')}
                </div>
              </div>
            </div>

            {/* Notes détaillées */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 mb-5 p-5 sm:p-6 bg-gray-50 rounded-lg">
              <div className="text-center">
                <p className="text-sm sm:text-base font-medium text-gray-700 mb-3">Pédagogie</p>
                <div className="flex justify-center mb-2">{renderStars(evaluation.note_pedagogie)}</div>
                <p className="text-base sm:text-lg font-semibold text-gray-900">{evaluation.note_pedagogie}/5</p>
              </div>
              <div className="text-center">
                <p className="text-sm sm:text-base font-medium text-gray-700 mb-3">Ponctualité</p>
                <div className="flex justify-center mb-2">{renderStars(evaluation.note_ponctualite)}</div>
                <p className="text-base sm:text-lg font-semibold text-gray-900">{evaluation.note_ponctualite}/5</p>
              </div>
              <div className="text-center">
                <p className="text-sm sm:text-base font-medium text-gray-700 mb-3">Clarté</p>
                <div className="flex justify-center mb-2">{renderStars(evaluation.note_clarte)}</div>
                <p className="text-base sm:text-lg font-semibold text-gray-900">{evaluation.note_clarte}/5</p>
              </div>
              <div className="text-center">
                <p className="text-sm sm:text-base font-medium text-gray-700 mb-3">Patience</p>
                <div className="flex justify-center mb-2">{renderStars(evaluation.note_patience)}</div>
                <p className="text-base sm:text-lg font-semibold text-gray-900">{evaluation.note_patience}/5</p>
              </div>
            </div>

            {/* Commentaire */}
            {evaluation.commentaire && evaluation.commentaire.trim() && (
              <div className="bg-gray-50 p-5 sm:p-6 rounded-lg">
                <p className="text-base sm:text-lg text-gray-700 italic break-words leading-relaxed">"{evaluation.commentaire}"</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {evaluationsFiltrees.length === 0 && (
        <div className="text-center py-12">
          <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune évaluation trouvée</h3>
          <p className="text-gray-500">Essayez de modifier vos filtres de recherche.</p>
        </div>
      )}

      {/* Modal de nouvelle évaluation */}
      {afficherFormulaire && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={() => setAfficherFormulaire(false)}>
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Nouvelle Évaluation</h2>
              <button
                onClick={() => {
                  setAfficherFormulaire(false);
                  setNouvelleEvaluation({
                    session_id: '',
                    critere_pedagogie: 5,
                    critere_ponctualite: 5,
                    critere_clarte: 5,
                    critere_patience: 5,
                    commentaire: '',
                    est_visible: true
                  });
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleSoumettreEvaluation} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Session terminée <span className="text-red-500">*</span>
                </label>
                {sessionsTerminees.length === 0 ? (
                  <div className="w-full px-3 py-4 border-2 border-dashed border-gray-300 rounded-lg bg-gray-50 text-center">
                    <Calendar className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600 mb-1">Aucune session terminée disponible</p>
                    <p className="text-xs text-gray-500">
                      {evaluations.length > 0 
                        ? 'Toutes vos sessions terminées ont déjà été évaluées.' 
                        : 'Vous devez avoir des sessions terminées pour créer une évaluation.'}
                    </p>
                  </div>
                ) : (
                  <select
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    value={nouvelleEvaluation.session_id}
                    onChange={(e) => setNouvelleEvaluation({...nouvelleEvaluation, session_id: e.target.value})}
                  >
                    <option value="">Sélectionner une session</option>
                    {sessionsTerminees.map((session: any) => {
                      const tuteur = session.tuteur?.user || {};
                      const tuteurNom = tuteur.prenom && tuteur.nom 
                        ? `${tuteur.prenom} ${tuteur.nom}` 
                        : 'Tuteur';
                      const matiere = session.cours?.matiere?.nom || 'Matière';
                      const dateDebut = new Date(session.date_heure_debut);
                      const dateFormatee = dateDebut.toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      });
                      const heure = dateDebut.toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit'
                      });
                      const duree = session.duree_minutes || 60;
                      
                      return (
                        <option key={session.id} value={session.id}>
                          {matiere} • {tuteurNom} • {dateFormatee} à {heure} • {duree}min
                        </option>
                      );
                    })}
                  </select>
                )}
                {sessionsTerminees.length > 0 && (
                  <p className="mt-1 text-xs text-gray-500">
                    {sessionsTerminees.length} session{sessionsTerminees.length > 1 ? 's' : ''} disponible{sessionsTerminees.length > 1 ? 's' : ''} pour évaluation
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Pédagogie
                </label>
                <div className="flex items-center space-x-4">
                  <select
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={nouvelleEvaluation.critere_pedagogie}
                    onChange={(e) => setNouvelleEvaluation({...nouvelleEvaluation, critere_pedagogie: Number(e.target.value)})}
                  >
                    {[5, 4, 3, 2, 1].map(note => (
                      <option key={note} value={note}>{note} étoile{note > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                  <div className="flex">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={`w-6 h-6 ${i < nouvelleEvaluation.critere_pedagogie ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ponctualité
                </label>
                <div className="flex items-center space-x-4">
                  <select
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={nouvelleEvaluation.critere_ponctualite}
                    onChange={(e) => setNouvelleEvaluation({...nouvelleEvaluation, critere_ponctualite: Number(e.target.value)})}
                  >
                    {[5, 4, 3, 2, 1].map(note => (
                      <option key={note} value={note}>{note} étoile{note > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                  <div className="flex">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={`w-6 h-6 ${i < nouvelleEvaluation.critere_ponctualite ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Clarté
                </label>
                <div className="flex items-center space-x-4">
                  <select
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={nouvelleEvaluation.critere_clarte}
                    onChange={(e) => setNouvelleEvaluation({...nouvelleEvaluation, critere_clarte: Number(e.target.value)})}
                  >
                    {[5, 4, 3, 2, 1].map(note => (
                      <option key={note} value={note}>{note} étoile{note > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                  <div className="flex">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={`w-6 h-6 ${i < nouvelleEvaluation.critere_clarte ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Patience
                </label>
                <div className="flex items-center space-x-4">
                  <select
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={nouvelleEvaluation.critere_patience}
                    onChange={(e) => setNouvelleEvaluation({...nouvelleEvaluation, critere_patience: Number(e.target.value)})}
                  >
                    {[5, 4, 3, 2, 1].map(note => (
                      <option key={note} value={note}>{note} étoile{note > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                  <div className="flex">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={`w-6 h-6 ${i < nouvelleEvaluation.critere_patience ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Commentaire
                </label>
                <textarea
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Partagez votre expérience avec ce tuteur..."
                  value={nouvelleEvaluation.commentaire}
                  onChange={(e) => setNouvelleEvaluation({...nouvelleEvaluation, commentaire: e.target.value})}
                />
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="recommande"
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  checked={nouvelleEvaluation.est_visible}
                  onChange={(e) => setNouvelleEvaluation({...nouvelleEvaluation, est_visible: e.target.checked})}
                />
                <label htmlFor="recommande" className="ml-2 block text-sm text-gray-900">
                  Je recommande ce tuteur
                </label>
              </div>

              <div className="flex justify-end space-x-4 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setAfficherFormulaire(false);
                    setNouvelleEvaluation({
                      session_id: '',
                      critere_pedagogie: 5,
                      critere_ponctualite: 5,
                      critere_clarte: 5,
                      critere_patience: 5,
                      commentaire: '',
                      est_visible: true
                    });
                  }}
                  className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={!nouvelleEvaluation.session_id || sessionsTerminees.length === 0}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed active:scale-98 transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Soumettre l'évaluation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SystemeEvaluation;