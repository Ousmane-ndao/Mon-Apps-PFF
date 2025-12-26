import React, { useState, useEffect } from 'react';
import { 
  CheckCircle, XCircle, Eye, FileText, Download, Calendar, MapPin, 
  User, Mail, Phone, Briefcase, GraduationCap, Loader2, Search,
  Check, X, AlertCircle
} from 'lucide-react';
import { adminAPI } from '../../lib/api';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';

interface TuteurEnAttente {
  id: number;
  user: {
    id: number;
    nom: string;
    prenom: string;
    email: string;
    telephone?: string;
    actif: boolean;
  };
  presentation?: string;
  experience?: string;
  specialites?: Array<{ id: number; nom: string }>;
  date_naissance?: string;
  adresse?: string;
  ville?: string;
  pays?: string;
  code_postal?: string;
  numero_cni?: string;
  profession?: string;
  formation_academique?: string;
  competences_techniques?: string;
  cv_url?: string;
  cv_nom_fichier?: string;
  piece_identite_url?: string;
  piece_identite_nom_fichier?: string;
  statut_validation: 'en_attente' | 'approuve' | 'rejete';
  commentaire_validation?: string;
  date_validation?: string;
  created_at: string;
}

const ValidationTuteurs: React.FC = () => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [tuteurs, setTuteurs] = useState<TuteurEnAttente[]>([]);
  const [tuteurSelectionne, setTuteurSelectionne] = useState<TuteurEnAttente | null>(null);
  const [chargement, setChargement] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [messageSucces, setMessageSucces] = useState('');
  const [messageErreur, setMessageErreur] = useState('');
  const [commentaire, setCommentaire] = useState('');

  useEffect(() => {
    if (utilisateurConnecte?.role === 'admin') {
      chargerTuteurs();
    }
  }, [utilisateurConnecte, recherche]);

  const chargerTuteurs = async () => {
    setChargement(true);
    try {
      const response = await adminAPI.tuteursEnAttente({ recherche });
      if (response.success && response.tuteurs) {
        const tuteursData = response.tuteurs.data || response.tuteurs;
        setTuteurs(Array.isArray(tuteursData) ? tuteursData : []);
      }
    } catch (error: any) {
      console.error('Erreur chargement tuteurs:', error);
      setMessageErreur(error?.message || 'Erreur lors du chargement des tuteurs');
    } finally {
      setChargement(false);
    }
  };

  const voirDetails = async (tuteurId: number) => {
    setChargement(true);
    try {
      const response = await adminAPI.voirTuteur(tuteurId);
      if (response.success && response.tuteur) {
        setTuteurSelectionne(response.tuteur);
      }
    } catch (error: any) {
      console.error('Erreur chargement détails:', error);
      setMessageErreur(error?.message || 'Erreur lors du chargement des détails');
    } finally {
      setChargement(false);
    }
  };

  const validerTuteur = async (tuteurId: number) => {
    if (!window.confirm('Êtes-vous sûr de vouloir valider ce tuteur ? Il sera visible pour les élèves.')) {
      return;
    }

    setChargement(true);
    try {
      const response = await adminAPI.validerTuteur(tuteurId, commentaire || undefined);
      if (response.success) {
        setMessageSucces('Tuteur validé avec succès');
        setTuteurSelectionne(null);
        setCommentaire('');
        await chargerTuteurs();
        setTimeout(() => setMessageSucces(''), 5000);
      }
    } catch (error: any) {
      console.error('Erreur validation:', error);
      setMessageErreur(error?.message || 'Erreur lors de la validation');
      setTimeout(() => setMessageErreur(''), 5000);
    } finally {
      setChargement(false);
    }
  };

  const rejeterTuteur = async (tuteurId: number) => {
    if (!commentaire.trim()) {
      setMessageErreur('Veuillez indiquer un motif de rejet');
      setTimeout(() => setMessageErreur(''), 5000);
      return;
    }

    if (!window.confirm('Êtes-vous sûr de vouloir rejeter ce tuteur ?')) {
      return;
    }

    setChargement(true);
    try {
      const response = await adminAPI.rejeterTuteur(tuteurId, commentaire);
      if (response.success) {
        setMessageSucces('Tuteur rejeté');
        setTuteurSelectionne(null);
        setCommentaire('');
        await chargerTuteurs();
        setTimeout(() => setMessageSucces(''), 5000);
      }
    } catch (error: any) {
      console.error('Erreur rejet:', error);
      setMessageErreur(error?.message || 'Erreur lors du rejet');
      setTimeout(() => setMessageErreur(''), 5000);
    } finally {
      setChargement(false);
    }
  };

  const telechargerDocument = async (type: 'cv' | 'piece_identite', tuteurId: number, nomFichier: string) => {
    try {
      if (type === 'cv') {
        await adminAPI.telechargerCV(tuteurId, nomFichier);
      } else {
        await adminAPI.telechargerPieceIdentite(tuteurId, nomFichier);
      }
    } catch (error: any) {
      console.error('Erreur téléchargement:', error);
      setMessageErreur(error?.message || 'Erreur lors du téléchargement du fichier');
      setTimeout(() => setMessageErreur(''), 5000);
    }
  };

  if (utilisateurConnecte?.role !== 'admin') {
    return (
      <div className="p-6 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
        <p className="text-red-600">Accès réservé aux administrateurs</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Validation des Tuteurs</h1>
          <p className="text-gray-600 mt-1">Gérez les demandes d'inscription des tuteurs</p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Rechercher un tuteur..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Messages de succès/erreur */}
      {messageSucces && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center space-x-2">
          <CheckCircle className="h-5 w-5" />
          <span>{messageSucces}</span>
        </div>
      )}

      {messageErreur && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center space-x-2">
          <XCircle className="h-5 w-5" />
          <span>{messageErreur}</span>
        </div>
      )}

      {tuteurSelectionne ? (
        // Vue détaillée du tuteur
        <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">
              {tuteurSelectionne.user.prenom} {tuteurSelectionne.user.nom}
            </h2>
            <button
              onClick={() => {
                setTuteurSelectionne(null);
                setCommentaire('');
              }}
              className="text-gray-600 hover:text-gray-800"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Informations personnelles */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                <User className="h-5 w-5" />
                <span>Informations personnelles</span>
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center space-x-2">
                  <Mail className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-600">Email:</span>
                  <span className="font-medium">{tuteurSelectionne.user.email}</span>
                </div>
                {tuteurSelectionne.user.telephone && (
                  <div className="flex items-center space-x-2">
                    <Phone className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">Téléphone:</span>
                    <span className="font-medium">{tuteurSelectionne.user.telephone}</span>
                  </div>
                )}
                {tuteurSelectionne.date_naissance && (
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">Date de naissance:</span>
                    <span className="font-medium">
                      {new Date(tuteurSelectionne.date_naissance).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                )}
                {tuteurSelectionne.numero_cni && (
                  <div className="flex items-center space-x-2">
                    <FileText className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">CNI:</span>
                    <span className="font-medium">{tuteurSelectionne.numero_cni}</span>
                  </div>
                )}
                {tuteurSelectionne.adresse && (
                  <div className="flex items-start space-x-2">
                    <MapPin className="h-4 w-4 text-gray-400 mt-1" />
                    <div>
                      <span className="text-gray-600">Adresse:</span>
                      <p className="font-medium">{tuteurSelectionne.adresse}</p>
                      {tuteurSelectionne.ville && (
                        <p className="text-gray-600">
                          {tuteurSelectionne.ville}
                          {tuteurSelectionne.code_postal && `, ${tuteurSelectionne.code_postal}`}
                          {tuteurSelectionne.pays && `, ${tuteurSelectionne.pays}`}
                        </p>
                      )}
                    </div>
                  </div>
                )}
                {tuteurSelectionne.profession && (
                  <div className="flex items-center space-x-2">
                    <Briefcase className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">Profession:</span>
                    <span className="font-medium">{tuteurSelectionne.profession}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Informations professionnelles */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                <GraduationCap className="h-5 w-5" />
                <span>Informations professionnelles</span>
              </h3>
              <div className="space-y-2 text-sm">
                {tuteurSelectionne.specialites && tuteurSelectionne.specialites.length > 0 && (
                  <div>
                    <span className="text-gray-600">Spécialités:</span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {tuteurSelectionne.specialites.map((spec) => (
                        <span
                          key={spec.id}
                          className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium"
                        >
                          {spec.nom}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {tuteurSelectionne.formation_academique && (
                  <div>
                    <span className="text-gray-600">Formation académique:</span>
                    <p className="font-medium mt-1 whitespace-pre-wrap">
                      {tuteurSelectionne.formation_academique}
                    </p>
                  </div>
                )}
                {tuteurSelectionne.competences_techniques && (
                  <div>
                    <span className="text-gray-600">Compétences techniques:</span>
                    <p className="font-medium mt-1 whitespace-pre-wrap">
                      {tuteurSelectionne.competences_techniques}
                    </p>
                  </div>
                )}
                {tuteurSelectionne.experience && (
                  <div>
                    <span className="text-gray-600">Expérience:</span>
                    <p className="font-medium mt-1 whitespace-pre-wrap">
                      {tuteurSelectionne.experience}
                    </p>
                  </div>
                )}
                {tuteurSelectionne.presentation && (
                  <div>
                    <span className="text-gray-600">Présentation:</span>
                    <p className="font-medium mt-1 whitespace-pre-wrap">
                      {tuteurSelectionne.presentation}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Documents */}
          <div className="border-t pt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
              <FileText className="h-5 w-5" />
              <span>Documents</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tuteurSelectionne.cv_url && (
                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">CV</p>
                      <p className="text-sm text-gray-600">{tuteurSelectionne.cv_nom_fichier}</p>
                    </div>
                    <button
                      onClick={() => telechargerDocument('cv', tuteurSelectionne.id, tuteurSelectionne.cv_nom_fichier || 'cv.pdf')}
                      className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Download className="h-4 w-4" />
                      <span>Télécharger</span>
                    </button>
                  </div>
                </div>
              )}
              {tuteurSelectionne.piece_identite_url && (
                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">Pièce d'identité</p>
                      <p className="text-sm text-gray-600">
                        {tuteurSelectionne.piece_identite_nom_fichier}
                      </p>
                    </div>
                    <button
                      onClick={() => telechargerDocument('piece_identite', tuteurSelectionne.id, tuteurSelectionne.piece_identite_nom_fichier || 'piece_identite.pdf')}
                      className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Download className="h-4 w-4" />
                      <span>Télécharger</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Commentaire et actions */}
          <div className="border-t pt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Commentaire (optionnel)
              </label>
              <textarea
                value={commentaire}
                onChange={(e) => setCommentaire(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
                placeholder="Ajouter un commentaire sur votre décision..."
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => validerTuteur(tuteurSelectionne.id)}
                disabled={chargement}
                className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                {chargement ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <Check className="h-5 w-5" />
                    <span>Valider le tuteur</span>
                  </>
                )}
              </button>
              <button
                onClick={() => rejeterTuteur(tuteurSelectionne.id)}
                disabled={chargement || !commentaire.trim()}
                className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {chargement ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <X className="h-5 w-5" />
                    <span>Rejeter</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        // Liste des tuteurs en attente
        <div className="bg-white rounded-lg shadow border border-gray-200">
          {chargement && tuteurs.length === 0 ? (
            <div className="p-12 text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600 mb-4" />
              <p className="text-gray-600">Chargement des tuteurs...</p>
            </div>
          ) : tuteurs.length === 0 ? (
            <div className="p-12 text-center">
              <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-4" />
              <p className="text-gray-600">Aucun tuteur en attente de validation</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tuteur
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Documents
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date d'inscription
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {tuteurs.map((tuteur) => (
                    <tr key={tuteur.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="h-10 w-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                            <span className="text-white text-sm font-semibold">
                              {tuteur.user.prenom[0]}{tuteur.user.nom[0]}
                            </span>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {tuteur.user.prenom} {tuteur.user.nom}
                            </div>
                            {tuteur.profession && (
                              <div className="text-sm text-gray-500">{tuteur.profession}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{tuteur.user.email}</div>
                        {tuteur.user.telephone && (
                          <div className="text-sm text-gray-500">{tuteur.user.telephone}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          {tuteur.cv_url && (
                            <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-medium">
                              CV
                            </span>
                          )}
                          {tuteur.piece_identite_url && (
                            <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                              CNI
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(tuteur.created_at).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => voirDetails(tuteur.id)}
                          className="text-blue-600 hover:text-blue-900 flex items-center space-x-1 ml-auto"
                        >
                          <Eye className="h-4 w-4" />
                          <span>Voir détails</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ValidationTuteurs;

