/**
 * Types pour les réponses API Laravel
 */

// Réponse API standard
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

// Réponse paginée Laravel
export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from?: number;
  to?: number;
}

// Réponse avec pagination
export interface ApiPaginatedResponse<T> {
  success: boolean;
  [key: string]: PaginatedResponse<T> | boolean | any;
}

// Réponse Login
export interface LoginResponse {
  success: boolean;
  message?: string;
  token: string;
  user: {
    id: number;
    nom: string;
    prenom: string;
    email: string;
    telephone?: string;
    avatar_url?: string;
    role: 'tuteur' | 'eleve' | 'admin';
    actif: boolean;
    tuteur?: any;
    eleve?: any;
    created_at: string;
    updated_at: string;
  };
  expires_in?: number;
}

// Réponse Register
export interface RegisterResponse extends LoginResponse {}

// Réponse Profile
export interface ProfileResponse {
  success: boolean;
  user: LoginResponse['user'];
}

// Réponse Session
export interface SessionResponse {
  id: number;
  tuteur_id: number;
  eleve_id: number;
  cours_id?: number;
  titre: string;
  description?: string;
  date_heure_debut: string;
  date_heure_fin: string;
  duree_minutes: number;
  statut: 'programmee' | 'en_cours' | 'terminee' | 'annulee' | 'reportee';
  prix: number;
  lien_videoconference?: string;
  notes_tuteur?: string;
  notes_eleve?: string;
  created_at: string;
  updated_at: string;
  tuteur?: any;
  eleve?: any;
  cours?: any;
}

// Réponse Sessions List
export interface SessionsListResponse extends ApiPaginatedResponse<SessionResponse> {
  sessions: PaginatedResponse<SessionResponse>;
}

// Réponse Cours
export interface CoursResponse {
  id: number;
  tuteur_id: number;
  matiere_id: number;
  titre: string;
  description: string;
  duree_minutes: number;
  prix: number;
  statut: 'brouillon' | 'publie' | 'archive';
  nombre_eleves: number;
  evaluation_moyenne: number;
  niveaux_cibles?: string[];
  created_at: string;
  updated_at: string;
  tuteur?: any;
  matiere?: any;
  niveaux_scolaires?: any[];
}

// Réponse Tuteur
export interface TuteurResponse {
  id: number;
  user_id: number;
  presentation?: string;
  experience?: string;
  diplomes?: any[];
  langues_enseignees?: string[];
  niveaux_acceptes?: string[];
  tarif_horaire_min: number;
  tarif_horaire_max: number;
  evaluation_moyenne: number;
  nombre_evaluations: number;
  nombre_sessions_total: number;
  revenus_total: number;
  statut: 'actif' | 'inactif' | 'suspendu';
  verifie: boolean;
  user?: {
    id: number;
    nom: string;
    prenom: string;
    email: string;
    telephone?: string;
    avatar_url?: string;
    role: 'tuteur';
  };
  specialites?: any[];
}

// Réponse Tuteurs List
export interface TuteursListResponse extends ApiPaginatedResponse<TuteurResponse> {
  tuteurs: PaginatedResponse<TuteurResponse>;
}

// Réponse Reservation
export interface ReservationResponse {
  id: number;
  eleve_id: number;
  tuteur_id: number;
  cours_id?: number;
  date_heure_souhaitee: string;
  duree_minutes: number;
  statut: 'en_attente' | 'confirmee' | 'annulee' | 'terminee';
  prix: number;
  notes?: string;
  date_confirmation?: string;
  date_annulation?: string;
  eleve?: any;
  tuteur?: any;
  cours?: any;
}

// Réponse Paiement
export interface PaiementResponse {
  id: number;
  user_id: number;
  type_paiement: 'session' | 'abonnement' | 'recharge';
  reference_id?: number;
  montant: number;
  devise: string;
  methode_paiement: 'stripe' | 'orange_money' | 'wave' | 'carte_bancaire';
  statut: 'en_attente' | 'en_cours' | 'reussie' | 'echec' | 'annule' | 'remboursee';
  transaction_id?: string;
  reference_externe?: string;
  frais_plateforme: number;
  montant_net?: number;
  numero_telephone?: string;
  metadata?: any;
  date_transaction?: string;
  created_at: string;
  updated_at: string;
}

// Réponse Ressource
export interface RessourceResponse {
  id: number;
  session_id?: number;
  cours_id?: number;
  titre: string;
  description?: string;
  type: 'document' | 'video' | 'audio' | 'lien' | 'image';
  fichier_url?: string;
  fichier_nom?: string;
  fichier_taille?: number;
  mime_type?: string;
  est_public: boolean;
  created_at: string;
  updated_at: string;
}

// Réponse Evaluation
export interface EvaluationResponse {
  id: number;
  session_id: number;
  evaluateur_id: number;
  evalue_id: number;
  note_globale: number;
  critere_pedagogie: number;
  critere_ponctualite: number;
  critere_patience: number;
  critere_clarte: number;
  commentaire?: string;
  est_visible: boolean;
  created_at: string;
  updated_at: string;
  session?: any;
  evaluateur?: any;
  evalue?: any;
}

