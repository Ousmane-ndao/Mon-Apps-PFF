import React, { useState } from 'react';
import { Eye, EyeOff, Mail, Lock, User, Phone, ArrowRight, Users, BookOpen, Upload, Briefcase, GraduationCap, FileText } from 'lucide-react';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';

interface FormulaireInscriptionProps {
  onBasculerVersConnexion: () => void;
}

const FormulaireInscription: React.FC<FormulaireInscriptionProps> = ({ onBasculerVersConnexion }) => {
  const [etapeActuelle, setEtapeActuelle] = useState(1);
  const [typeUtilisateur, setTypeUtilisateur] = useState<'tuteur' | 'eleve' | null>(null);
  const [donneesFormulaire, setDonneesFormulaire] = useState({
    prenom: '',
    nom: '',
    email: '',
    telephone: '',
    motDePasse: '',
    confirmerMotDePasse: '',
    // Spécifique aux tuteurs
    specialites: [] as string[],
    experience: '',
    diplomes: '',
    presentation: '',
    // Informations professionnelles (tuteurs)
    profession: '',
    formationAcademique: '',
    competencesTechniques: '',
    // CV et documents
    cvFile: null as File | null,
    pieceIdentiteFile: null as File | null,
    // Spécifique aux élèves
    niveau: '',
    objectifs: ''
  });
  const [afficherMotDePasse, setAfficherMotDePasse] = useState(false);
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ cv: number; pieceIdentite: number }>({ cv: 0, pieceIdentite: 0 });

  const { sInscrire } = utiliserAuthentification();

  const matieres = [
    'Mathématiques', 'Physique', 'Chimie', 'Biologie', 'Français', 
    'Anglais', 'Histoire', 'Géographie', 'Informatique', 'Philosophie'
  ];

  const niveaux = [
    'Primaire', 'Collège', 'Lycée', 'Université', 'Formation professionnelle'
  ];

  const gererChangementChamp = (champ: string, valeur: any) => {
    setDonneesFormulaire(prev => ({
      ...prev,
      [champ]: valeur
    }));
  };

  const gererEtapeSuivante = () => {
    if (etapeActuelle === 1 && typeUtilisateur) {
      setEtapeActuelle(2);
    } else if (etapeActuelle === 2) {
      // Validation des champs obligatoires
      if (!donneesFormulaire.prenom || !donneesFormulaire.nom || !donneesFormulaire.email) {
        setErreur('Veuillez remplir tous les champs obligatoires');
        return;
      }
      // Pour les tuteurs, passer à l'étape 3 (informations personnelles détaillées)
      // Pour les élèves, passer directement à l'étape 4 (mot de passe)
      if (typeUtilisateur === 'tuteur') {
        setEtapeActuelle(3);
      } else {
        setEtapeActuelle(4);
      }
    } else if (etapeActuelle === 3 && typeUtilisateur === 'tuteur') {
      // Validation des documents pour les tuteurs
      if (!donneesFormulaire.cvFile) {
        setErreur('Veuillez télécharger votre CV');
        return;
      }
      if (!donneesFormulaire.pieceIdentiteFile) {
        setErreur('Veuillez télécharger votre pièce d\'identité');
        return;
      }
      setEtapeActuelle(4);
    }
    setErreur('');
  };

  const gererEtapePrecedente = () => {
    if (etapeActuelle > 1) {
      setEtapeActuelle(etapeActuelle - 1);
      setErreur('');
    }
  };

  const gererSoumission = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur('');

    // Validation du mot de passe
    if (!donneesFormulaire.motDePasse || donneesFormulaire.motDePasse.length < 6) {
      setErreur('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    if (donneesFormulaire.motDePasse !== donneesFormulaire.confirmerMotDePasse) {
      setErreur('Les mots de passe ne correspondent pas');
      return;
    }

    // Validation spécifique pour les tuteurs
    if (typeUtilisateur === 'tuteur') {
      if (!donneesFormulaire.specialites || donneesFormulaire.specialites.length === 0) {
        setErreur('Veuillez sélectionner au moins une spécialité');
        return;
      }
      // Validation des documents pour les tuteurs
      if (!donneesFormulaire.cvFile) {
        setErreur('Veuillez télécharger votre CV');
        return;
      }
      if (!donneesFormulaire.pieceIdentiteFile) {
        setErreur('Veuillez télécharger votre pièce d\'identité');
        return;
      }
    }

    setChargement(true);

    try {
      const donneesInscription = {
        ...donneesFormulaire,
        role: typeUtilisateur
      };
      
      await sInscrire(donneesInscription);
    } catch (error: any) {
      // Afficher le message d'erreur du backend
      const messageErreur = error?.message || error?.response?.data?.message || 'Erreur lors de l\'inscription. Veuillez réessayer.';
      setErreur(messageErreur);
      console.error('Erreur inscription:', error);
    } finally {
      setChargement(false);
    }
  };

  const gererSelectionSpecialite = (matiere: string) => {
    const specialitesActuelles = donneesFormulaire.specialites;
    if (specialitesActuelles.includes(matiere)) {
      gererChangementChamp('specialites', specialitesActuelles.filter(s => s !== matiere));
    } else {
      gererChangementChamp('specialites', [...specialitesActuelles, matiere]);
    }
  };

  // Étape 1: Choix du type d'utilisateur
  if (etapeActuelle === 1) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
        <div className="max-w-2xl w-full">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Kay diague<span className="text-orange-500">.sn</span>
            </h1>
            <p className="text-gray-600">
              Rejoignez notre communauté d'apprentissage
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
            <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">
              Choisissez votre profil
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Tuteur */}
              <button
                onClick={() => setTypeUtilisateur('tuteur')}
                className={`p-6 rounded-xl border-2 transition-all hover:shadow-lg ${
                  typeUtilisateur === 'tuteur'
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
              >
                <div className="text-center">
                  <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                    <Users className="text-blue-600" size={32} />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">Tuteur</h3>
                  <p className="text-gray-600 text-sm mb-4">
                    Partagez vos connaissances et enseignez à des élèves motivés
                  </p>
                  <ul className="text-xs text-gray-500 space-y-1">
                    <li>• Créez vos propres cours</li>
                    <li>• Fixez vos tarifs</li>
                    <li>• Gagnez de l'argent en enseignant</li>
                  </ul>
                </div>
              </button>

              {/* Élève */}
              <button
                onClick={() => setTypeUtilisateur('eleve')}
                className={`p-6 rounded-xl border-2 transition-all hover:shadow-lg ${
                  typeUtilisateur === 'eleve'
                    ? 'border-green-500 bg-green-50'
                    : 'border-gray-200 hover:border-green-300'
                }`}
              >
                <div className="text-center">
                  <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                    <BookOpen className="text-green-600" size={32} />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">Élève</h3>
                  <p className="text-gray-600 text-sm mb-4">
                    Apprenez avec les meilleurs tuteurs dans toutes les matières
                  </p>
                  <ul className="text-xs text-gray-500 space-y-1">
                    <li>• Cours personnalisés</li>
                    <li>• Horaires flexibles</li>
                    <li>• Suivi de progression</li>
                  </ul>
                </div>
              </button>
            </div>

            {typeUtilisateur && (
              <div className="mt-8 flex justify-between">
                <button
                  onClick={onBasculerVersConnexion}
                  className="px-6 py-2 text-gray-600 hover:text-gray-800 font-medium"
                >
                  Déjà un compte ?
                </button>
                <button
                  onClick={gererEtapeSuivante}
                  className="flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
                >
                  <span>Continuer</span>
                  <ArrowRight size={18} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Kay diague<span className="text-orange-500">.sn</span>
          </h1>
          <p className="text-gray-600">
            Inscription {typeUtilisateur === 'tuteur' ? 'Tuteur' : 'Élève'}
          </p>
        </div>

        {/* Indicateur de progression */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-2">
            {(typeUtilisateur === 'tuteur' ? [1, 2, 3, 4, 5] : [1, 2, 3, 4]).map((etape) => (
              <div
                key={etape}
                className={`w-3 h-3 rounded-full ${
                  etape <= etapeActuelle ? 'bg-blue-600' : 'bg-gray-300'
                }`}
              />
            ))}
          </div>
          <p className="text-center text-sm text-gray-500 mt-2">
            Étape {etapeActuelle} sur {typeUtilisateur === 'tuteur' ? 5 : 4}
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          <form onSubmit={gererSoumission}>
            {erreur && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-6">
                <p className="text-red-600 text-sm">{erreur}</p>
              </div>
            )}

            {/* Étape 2: Informations personnelles */}
            {etapeActuelle === 2 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Informations personnelles
                </h3>
                {typeUtilisateur === 'tuteur' && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                    <p className="text-sm text-blue-800">
                      <strong>Note :</strong> Vous serez invité à créer votre mot de passe à l'étape suivante, après avoir fourni vos informations personnelles détaillées et vos documents.
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Prénom *
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                    <input
                      type="text"
                      value={donneesFormulaire.prenom}
                      onChange={(e) => gererChangementChamp('prenom', e.target.value)}
                      className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nom *
                    </label>
                    <input
                      type="text"
                      value={donneesFormulaire.nom}
                      onChange={(e) => gererChangementChamp('nom', e.target.value)}
                      className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                    <input
                      type="email"
                      value={donneesFormulaire.email}
                      onChange={(e) => gererChangementChamp('email', e.target.value)}
                      className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Téléphone
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                    <input
                      type="tel"
                      value={donneesFormulaire.telephone}
                      onChange={(e) => gererChangementChamp('telephone', e.target.value)}
                      className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="+221 XX XXX XX XX"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Étape 3: Informations professionnelles et documents (uniquement pour les tuteurs) */}
            {etapeActuelle === 3 && typeUtilisateur === 'tuteur' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Informations professionnelles et documents
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Ces informations seront vérifiées par l'administrateur avant la validation de votre profil.
                </p>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Profession
                  </label>
                  <div className="relative">
                    <Briefcase className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                    <input
                      type="text"
                      value={donneesFormulaire.profession}
                      onChange={(e) => gererChangementChamp('profession', e.target.value)}
                      className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Ex: Enseignant, Ingénieur..."
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Formation académique
                  </label>
                  <div className="relative">
                    <GraduationCap className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                    <textarea
                      value={donneesFormulaire.formationAcademique}
                      onChange={(e) => gererChangementChamp('formationAcademique', e.target.value)}
                      className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows={3}
                      placeholder="Diplômes, certifications, formations..."
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Compétences techniques
                  </label>
                  <textarea
                    value={donneesFormulaire.competencesTechniques}
                    onChange={(e) => gererChangementChamp('competencesTechniques', e.target.value)}
                    className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={3}
                    placeholder="Compétences spécifiques, outils maîtrisés..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    CV (PDF, DOC, DOCX) *
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          if (file.size > 5 * 1024 * 1024) {
                            setErreur('Le fichier CV ne doit pas dépasser 5 Mo');
                            return;
                          }
                          gererChangementChamp('cvFile', file);
                          setErreur(''); // Réinitialiser l'erreur si un fichier valide est sélectionné
                        }
                      }}
                      className="hidden"
                      id="cv-upload"
                    />
                    <label
                      htmlFor="cv-upload"
                      className="cursor-pointer flex flex-col items-center space-y-2"
                    >
                      <Upload className="h-8 w-8 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        {donneesFormulaire.cvFile ? donneesFormulaire.cvFile.name : 'Cliquez pour télécharger votre CV'}
                      </span>
                      <span className="text-xs text-gray-500">PDF, DOC ou DOCX (max 5 Mo)</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Pièce d'identité (CNI, Passeport) *
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          if (file.size > 5 * 1024 * 1024) {
                            setErreur('Le fichier ne doit pas dépasser 5 Mo');
                            return;
                          }
                          gererChangementChamp('pieceIdentiteFile', file);
                          setErreur(''); // Réinitialiser l'erreur si un fichier valide est sélectionné
                        }
                      }}
                      className="hidden"
                      id="piece-identite-upload"
                    />
                    <label
                      htmlFor="piece-identite-upload"
                      className="cursor-pointer flex flex-col items-center space-y-2"
                    >
                      <FileText className="h-8 w-8 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        {donneesFormulaire.pieceIdentiteFile ? donneesFormulaire.pieceIdentiteFile.name : 'Cliquez pour télécharger votre pièce d\'identité'}
                      </span>
                      <span className="text-xs text-gray-500">PDF, JPG ou PNG (max 5 Mo)</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Étape 4: Mot de passe et informations spécifiques */}
            {etapeActuelle === 4 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Sécurité et préférences
                </h3>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mot de passe *
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                    <input
                      type={afficherMotDePasse ? 'text' : 'password'}
                      value={donneesFormulaire.motDePasse}
                      onChange={(e) => gererChangementChamp('motDePasse', e.target.value)}
                      className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-3"
                      onClick={() => setAfficherMotDePasse(!afficherMotDePasse)}
                    >
                      {afficherMotDePasse ? (
                        <EyeOff className="h-5 w-5 text-gray-400" />
                      ) : (
                        <Eye className="h-5 w-5 text-gray-400" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Confirmer le mot de passe *
                  </label>
                  <input
                    type="password"
                    value={donneesFormulaire.confirmerMotDePasse}
                    onChange={(e) => gererChangementChamp('confirmerMotDePasse', e.target.value)}
                    className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Champs spécifiques aux tuteurs */}
                {typeUtilisateur === 'tuteur' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Spécialités *
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {matieres.map((matiere) => (
                          <button
                            key={matiere}
                            type="button"
                            onClick={() => gererSelectionSpecialite(matiere)}
                            className={`px-3 py-2 text-sm rounded-lg border transition-colors ${
                              donneesFormulaire.specialites.includes(matiere)
                                ? 'bg-blue-50 border-blue-500 text-blue-700'
                                : 'bg-gray-50 border-gray-300 text-gray-700 hover:bg-gray-100'
                            }`}
                          >
                            {matiere}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Expérience d'enseignement
                      </label>
                      <textarea
                        value={donneesFormulaire.experience}
                        onChange={(e) => gererChangementChamp('experience', e.target.value)}
                        className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        rows={3}
                        placeholder="Décrivez brièvement votre expérience..."
                      />
                    </div>
                  </>
                )}

                {/* Champs spécifiques aux élèves */}
                {typeUtilisateur === 'eleve' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Niveau d'études *
                      </label>
                      <select
                        value={donneesFormulaire.niveau}
                        onChange={(e) => gererChangementChamp('niveau', e.target.value)}
                        className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Sélectionnez votre niveau</option>
                        {niveaux.map((niveau) => (
                          <option key={niveau} value={niveau}>{niveau}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Objectifs d'apprentissage
                      </label>
                      <textarea
                        value={donneesFormulaire.objectifs}
                        onChange={(e) => gererChangementChamp('objectifs', e.target.value)}
                        className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        rows={3}
                        placeholder="Quels sont vos objectifs d'apprentissage ?"
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Boutons de navigation */}
            <div className="flex justify-between mt-8">
              <button
                type="button"
                onClick={gererEtapePrecedente}
                className="px-6 py-2 text-gray-600 hover:text-gray-800 font-medium"
              >
                Retour
              </button>

              {(etapeActuelle === 2 || (etapeActuelle === 3 && typeUtilisateur === 'tuteur')) ? (
                <button
                  type="button"
                  onClick={gererEtapeSuivante}
                  className="flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
                >
                  <span>Continuer</span>
                  <ArrowRight size={18} />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={chargement}
                  className="flex items-center space-x-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
                >
                  {chargement ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <>
                      <span>Créer mon compte</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              )}
            </div>
          </form>

          {/* Lien vers connexion */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Déjà un compte ?{' '}
              <button
                onClick={onBasculerVersConnexion}
                className="font-medium text-blue-600 hover:text-blue-700"
              >
                Se connecter
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FormulaireInscription;