// Types et interfaces pour la plateforme Kay diague.sn

export interface Utilisateur {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  avatar?: string;
  role: 'tuteur' | 'eleve';
  dateInscription: Date;
  actif: boolean;
}

export interface Tuteur extends Utilisateur {
  role: 'tuteur';
  specialites: string[];
  tarifs: {
    [matiere: string]: number;
  };
  disponibilites: DisponibiliteCreneaux[];
  evaluationMoyenne: number;
  nombreEvaluations: number;
  presentation: string;
  experience: string;
  diplomes: Diplome[];
  languesEnseignees: string[];
  niveauxAcceptes: string[];
}

export interface Eleve extends Utilisateur {
  role: 'eleve';
  niveau: string;
  matieresPreferes: string[];
  objectifs: string;
  historiqueNotes: NoteSession[];
}

export interface DisponibiliteCreneaux {
  jourSemaine: number; // 0-6 (dimanche à samedi)
  heureDebut: string; // "08:00"
  heureFin: string; // "18:00"
}

export interface Diplome {
  nom: string;
  etablissement: string;
  anneeObtention: number;
  niveau: string;
}

export interface SessionCours {
  id: string;
  tuteurId: string;
  eleveId: string;
  matiere: string;
  dateHeureDebut: Date;
  dateHeureFin: Date;
  statut: 'programmee' | 'en_cours' | 'terminee' | 'annulee';
  prix: number;
  lienVideoconference: string;
  documentsPartages: DocumentPartage[];
  notesSession?: string;
  evaluationTuteur?: EvaluationTuteur;
  evaluationEleve?: EvaluationEleve;
}

export interface DocumentPartage {
  id: string;
  nom: string;
  type: 'pdf' | 'doc' | 'image' | 'video';
  urlFichier: string;
  tailleFichier: number;
  dateTelechargement: Date;
}

export interface EvaluationTuteur {
  noteGlobale: number; // 1-5
  commentaire: string;
  criteresEvaluation: {
    pedagogie: number;
    ponctualite: number;
    clarte: number;
    patience: number;
  };
}

export interface EvaluationEleve {
  participation: number; // 1-5
  comprehension: number; // 1-5
  commentaire: string;
}

export interface NoteSession {
  sessionId: string;
  matiere: string;
  noteObtenue?: number;
  objectifsAtteints: string[];
  difficultes: string[];
  recommandations: string;
}

export interface Notification {
  id: string;
  utilisateurId: string;
  type: 'session_programmee' | 'session_annulee' | 'nouveau_message' | 'evaluation_recue' | 'paiement_effectue';
  titre: string;
  message: string;
  dateCreation: Date;
  lue: boolean;
}

export interface Abonnement {
  id: string;
  eleveId: string;
  typeAbonnement: 'basique' | 'premium' | 'illimite';
  dateDebut: Date;
  dateFin: Date;
  actif: boolean;
  prix: number;
  nombreSessionsIncluses: number;
  sessionsUtilisees: number;
}

export interface Paiement {
  id: string;
  utilisateurId: string;
  montant: number;
  devise: string;
  methodePaiement: 'stripe' | 'paypal' | 'mobile_money';
  statut: 'en_attente' | 'valide' | 'echec' | 'rembourse';
  dateTransaction: Date;
  sessionId?: string;
  abonnementId?: string;
}