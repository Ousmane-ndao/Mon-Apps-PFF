import React, { useState, useEffect } from 'react';
import { Star, MessageSquare, ThumbsUp, Filter, Search, Calendar, User, Loader2 } from 'lucide-react';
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
      const evaluationsAdaptees: Evaluation[] = evaluationsRecues.map((evaluationData: any) => {
        const session = evaluationData.session || {};
        const tuteur = session.tuteur || {};
        const tuteurUser = tuteur.user || {};
        const eleveUser = evaluationData.evaluateur || {};
        
        // Convertir note_globale de /10 à /5
        const noteGlobale = parseFloat(evaluationData.note_globale) / 2;
        
        return {
          id: evaluationData.id.toString(),
          eleve_nom: eleveUser.prenom && eleveUser.nom 
            ? `${eleveUser.prenom} ${eleveUser.nom}` 
            : 'Élève',
          tuteur_nom: tuteurUser.prenom && tuteurUser.nom
            ? `${tuteurUser.prenom} ${tuteurUser.nom}`
            : 'Tuteur',
          matiere: session.cours?.matiere?.nom || 'Matière',
          note_globale: noteGlobale,
          note_pedagogie: parseInt(evaluationData.critere_pedagogie) || 0,
          note_ponctualite: parseInt(evaluationData.critere_ponctualite) || 0,
          note_clarte: parseInt(evaluationData.critere_clarte) || 0,
          note_patience: parseInt(evaluationData.critere_patience) || 0,
          commentaire: evaluationData.commentaire || '',
          date_evaluation: evaluationData.created_at || new Date().toISOString(),
          recommande: evaluationData.est_visible !== false,
          session_type: session.cours?.nombre_eleves && session.cours.nombre_eleves > 1 ? 'groupe' : 'individuel'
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
    const correspondRecherche = evaluation.tuteur_nom.toLowerCase().includes(rechercheTexte.toLowerCase()) ||
                               evaluation.matiere.toLowerCase().includes(rechercheTexte.toLowerCase()) ||
                               evaluation.commentaire.toLowerCase().includes(rechercheTexte.toLowerCase());
    
    return correspondRecherche;
  });
  const moyenneGlobale = evaluations.length > 0 
    ? (evaluations.reduce((sum, evaluation) => sum + evaluation.note_globale, 0) / evaluations.length).toFixed(1)
    : '0';

  const renderStars = (note: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${i < Math.floor(note) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
      />
    ));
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
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Système d'Évaluation</h1>
        <p className="text-gray-600">Consultez et gérez les évaluations des tuteurs</p>
      </div>

      {/* Statistiques rapides */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <Star className="w-8 h-8 text-yellow-500 mr-3" />
            <div>
              <p className="text-sm font-medium text-gray-600">Note Moyenne</p>
              <p className="text-2xl font-bold text-gray-900">{moyenneGlobale}/5</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <MessageSquare className="w-8 h-8 text-blue-500 mr-3" />
            <div>
              <p className="text-sm font-medium text-gray-600">Total Évaluations</p>
              <p className="text-2xl font-bold text-gray-900">{evaluations.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <ThumbsUp className="w-8 h-8 text-green-500 mr-3" />
            <div>
              <p className="text-sm font-medium text-gray-600">Recommandations</p>
              <p className="text-2xl font-bold text-gray-900">
                {evaluations.filter(e => e.recommande).length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <User className="w-8 h-8 text-purple-500 mr-3" />
            <div>
              <p className="text-sm font-medium text-gray-600">Tuteurs Évalués</p>
              <p className="text-2xl font-bold text-gray-900">
                {new Set(evaluations.map(e => e.tuteur_nom)).size}
              </p>
            </div>
          </div>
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
          {utilisateurConnecte?.role === 'eleve' && (
            <button
              onClick={() => setAfficherFormulaire(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Nouvelle Évaluation
            </button>
          )}
        </div>
      </div>

      {/* Liste des évaluations */}
      <div className="space-y-6">
        {evaluationsFiltrees.map((evaluation) => (
          <div key={evaluation.id} className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">{evaluation.tuteur_nom}</h3>
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                    {evaluation.matiere}
                  </span>
                  <span className={`px-2 py-1 text-sm rounded-full ${
                    evaluation.session_type === 'individuel' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-purple-100 text-purple-800'
                  }`}>
                    {evaluation.session_type === 'individuel' ? 'Cours individuel' : 'Cours en groupe'}
                  </span>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex">{renderStars(evaluation.note_globale)}</div>
                  <span className="text-sm font-medium text-gray-700">
                    {evaluation.note_globale}/5
                  </span>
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 p-4 bg-gray-50 rounded-lg">
              <div className="text-center">
                <p className="text-sm text-gray-600">Pédagogie</p>
                <div className="flex justify-center">{renderStars(evaluation.note_pedagogie)}</div>
                <p className="text-sm font-medium">{evaluation.note_pedagogie}/5</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Ponctualité</p>
                <div className="flex justify-center">{renderStars(evaluation.note_ponctualite)}</div>
                <p className="text-sm font-medium">{evaluation.note_ponctualite}/5</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Clarté</p>
                <div className="flex justify-center">{renderStars(evaluation.note_clarte)}</div>
                <p className="text-sm font-medium">{evaluation.note_clarte}/5</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Patience</p>
                <div className="flex justify-center">{renderStars(evaluation.note_patience)}</div>
                <p className="text-sm font-medium">{evaluation.note_patience}/5</p>
              </div>
            </div>

            {/* Commentaire */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-gray-700 italic">"{evaluation.commentaire}"</p>
            </div>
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
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Nouvelle Évaluation</h2>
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