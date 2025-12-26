/**
 * Client API pour communiquer avec le backend Laravel
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

interface RequestOptions extends RequestInit {
  params?: Record<string, any>;
}

class ApiClient {
  private baseURL: string;
  private token: string | null = null;
  private isRefreshing: boolean = false;
  private failedQueue: Array<{ resolve: (value: any) => void; reject: (error: any) => void }> = [];

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    // Récupérer le token depuis localStorage
    this.token = localStorage.getItem('auth_token');
  }

  /**
   * Définir le token d'authentification
   */
  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
    }
  }

  /**
   * Obtenir le token actuel
   */
  getToken(): string | null {
    return this.token || localStorage.getItem('auth_token');
  }

  /**
   * Construire l'URL avec les paramètres de requête
   */
  private buildURL(endpoint: string, params?: Record<string, any>): string {
    const url = new URL(`${this.baseURL}${endpoint}`);
    
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key] !== null && params[key] !== undefined) {
          url.searchParams.append(key, String(params[key]));
        }
      });
    }

    return url.toString();
  }

  /**
   * Rafraîchir le token
   */
  private async refreshToken(): Promise<boolean> {
    if (this.isRefreshing) {
      // Attendre que le rafraîchissement en cours se termine
      return new Promise((resolve) => {
        this.failedQueue.push({
          resolve: (value: any) => resolve(value),
          reject: () => resolve(false)
        });
      });
    }

    this.isRefreshing = true;
    const token = this.getToken();

    if (!token) {
      this.isRefreshing = false;
      this.processQueue(null);
      return false;
    }

    try {
      const response = await fetch(`${this.baseURL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      const refreshData = await response.json();

      if (response.ok && refreshData.success && refreshData.token) {
        this.setToken(refreshData.token);
        this.isRefreshing = false;
        this.processQueue(refreshData.token);
        return true;
      }

      // Échec du rafraîchissement
      this.setToken(null);
      localStorage.removeItem('auth_token');
      localStorage.removeItem('utilisateurConnecte');
      this.isRefreshing = false;
      this.processQueue(null);
      return false;
    } catch (error) {
      this.setToken(null);
      localStorage.removeItem('auth_token');
      localStorage.removeItem('utilisateurConnecte');
      this.isRefreshing = false;
      this.processQueue(null);
      return false;
    }
  }

  /**
   * Traiter la file d'attente des requêtes en échec
   */
  private processQueue(newToken: string | null) {
    this.failedQueue.forEach((promise) => {
      if (newToken) {
        promise.resolve(newToken);
      } else {
        promise.reject(new Error('Session expirée. Veuillez vous reconnecter.'));
      }
    });
    this.failedQueue = [];
  }

  /**
   * Faire une requête HTTP
   */
  private async request<T>(
    endpoint: string,
    options: RequestOptions = {},
    retryOn401: boolean = true
  ): Promise<T> {
    const { params, ...fetchOptions } = options;

    const url = this.buildURL(endpoint, params);
    const token = this.getToken();

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...(fetchOptions.headers || {}),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        headers,
      });

      let data;
      try {
        data = await response.json();
      } catch (e) {
        // Si la réponse n'est pas du JSON, essayer de lire le texte
        const text = await response.text();
        throw new Error(`Erreur ${response.status}: ${text || response.statusText}`);
      }

      if (!response.ok) {
        // Erreurs de validation (422)
        if (response.status === 422 && data.errors) {
          const errorMessages = Object.values(data.errors).flat() as string[];
          throw new Error(errorMessages.join(', ') || data.message || 'Erreur de validation');
        }
        
        // Erreurs d'authentification (401)
        if (response.status === 401) {
          // Ne pas essayer de rafraîchir pour les routes d'auth elles-mêmes
          if (endpoint.includes('/auth/refresh') || endpoint.includes('/auth/login') || endpoint.includes('/auth/register')) {
            this.setToken(null);
            localStorage.removeItem('auth_token');
            localStorage.removeItem('utilisateurConnecte');
            throw new Error('Session expirée. Veuillez vous reconnecter.');
          }

          // Essayer de rafraîchir le token une seule fois
          if (retryOn401) {
            const refreshed = await this.refreshToken();
            if (refreshed) {
              // Réessayer la requête avec le nouveau token
              return this.request<T>(endpoint, options, false);
            }
          }

          // Si le rafraîchissement a échoué ou si on a déjà réessayé
          this.setToken(null);
          localStorage.removeItem('auth_token');
          localStorage.removeItem('utilisateurConnecte');
          throw new Error('Session expirée. Veuillez vous reconnecter.');
        }
        
        // Erreurs serveur (500, etc.) - afficher le message d'erreur détaillé
        const errorMessage = data?.error || data?.message || `Erreur ${response.status}: ${response.statusText}`;
        const error = new Error(errorMessage);
        (error as any).response = { data, status: response.status };
        throw error;
      }

      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Erreur réseau');
    }
  }

  /**
   * Requête GET
   */
  async get<T>(endpoint: string, params?: Record<string, any>): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'GET',
      params,
    });
  }

  /**
   * Requête POST
   */
  async post<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  /**
   * Requête PUT
   */
  async put<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  /**
   * Requête PATCH
   */
  async patch<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  /**
   * Requête DELETE
   */
  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'DELETE',
    });
  }

  /**
   * Upload de fichier
   */
  async uploadFile<T>(
    endpoint: string,
    file: File,
    additionalData?: Record<string, any>,
    method: 'POST' | 'PUT' = 'POST'
  ): Promise<T> {
    const token = this.getToken();
    const formData = new FormData();
    
    formData.append('fichier', file);
    
    if (additionalData) {
      Object.keys(additionalData).forEach(key => {
        // Ne pas envoyer les valeurs null ou undefined
        if (additionalData[key] !== null && additionalData[key] !== undefined) {
          // Gérer les booléens - les convertir en "1" ou "0" pour Laravel
          if (typeof additionalData[key] === 'boolean') {
            formData.append(key, additionalData[key] ? '1' : '0');
          }
          // Gérer les tableaux et objets
          else if (Array.isArray(additionalData[key])) {
            formData.append(key, JSON.stringify(additionalData[key]));
          } else if (typeof additionalData[key] === 'object') {
            formData.append(key, JSON.stringify(additionalData[key]));
          } else {
            formData.append(key, String(additionalData[key]));
          }
        }
      });
    }

    const headers: HeadersInit = {
      'Accept': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method,
      headers,
      body: formData,
    });

    let data;
    try {
      data = await response.json();
    } catch (e) {
      const text = await response.text();
      throw new Error(`Erreur ${response.status}: ${text || response.statusText}`);
    }

    if (!response.ok) {
      // Gérer les erreurs de validation détaillées
      const errorMessage = data?.message || data?.error || `Erreur ${response.status}: ${response.statusText}`;
      if (data?.errors) {
        const firstError = Object.values(data.errors)[0];
        const detailedError = Array.isArray(firstError) ? firstError[0] : firstError;
        throw new Error(detailedError || errorMessage);
      }
      throw new Error(errorMessage);
    }

    return data;
  }

  /**
   * Upload de plusieurs fichiers avec données
   */
  async uploadFiles<T>(
    endpoint: string,
    files: Record<string, File>,
    additionalData?: Record<string, any>,
    method: 'POST' | 'PUT' = 'POST'
  ): Promise<T> {
    const token = this.getToken();
    const formData = new FormData();
    
    // Ajouter tous les fichiers
    Object.keys(files).forEach(key => {
      if (files[key]) {
        formData.append(key, files[key]);
      }
    });
    
    // Ajouter les données supplémentaires
    if (additionalData) {
      Object.keys(additionalData).forEach(key => {
        const value = additionalData[key];
        // Gérer les tableaux - Laravel attend le format natif key[] pour chaque élément
        if (Array.isArray(value)) {
          // Pour les tableaux, utiliser la syntaxe Laravel natif: key[] pour chaque élément
          // Même pour les tableaux vides, on doit envoyer au moins une entrée pour que Laravel comprenne que c'est un tableau
          if (value.length === 0) {
            // Pour un tableau vide, envoyer une entrée vide avec la syntaxe []
            // Cela permet à Laravel de comprendre que c'est un tableau vide
            formData.append(`${key}[]`, '');
          } else {
            // Pour chaque élément du tableau, utiliser la syntaxe key[]
            value.forEach((item) => {
              formData.append(`${key}[]`, String(item));
            });
          }
        } else if (value !== null && value !== undefined) {
          if (typeof value === 'object') {
            // Pour les objets, utiliser JSON
            formData.append(key, JSON.stringify(value));
          } else {
            formData.append(key, String(value));
          }
        }
        // Si value est null ou undefined, on ne l'envoie pas (Laravel utilisera la valeur par défaut)
      });
    }

    const headers: HeadersInit = {
      'Accept': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method,
      headers,
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      const errorMessage = data.message || data.error || 'Erreur lors de l\'upload';
      const error = new Error(errorMessage);
      (error as any).response = { data };
      throw error;
    }

    return data;
  }
}

// Instance singleton du client API
export const api = new ApiClient(API_URL);

// Fonctions utilitaires pour les endpoints courants
export const authAPI = {
  register: (data: any) => api.post('/auth/register', data),
  registerWithFiles: (data: any, cvFile?: File, pieceIdentiteFile?: File) => {
    // Si des fichiers sont fournis, utiliser uploadFiles
    if (cvFile || pieceIdentiteFile) {
      const files: Record<string, File> = {};
      if (cvFile) files['cv_file'] = cvFile;
      if (pieceIdentiteFile) files['piece_identite_file'] = pieceIdentiteFile;
      
      return api.uploadFiles('/auth/register', files, data, 'POST');
    }
    // Sinon, utiliser la méthode normale
    return api.post('/auth/register', data);
  },
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  logout: () => api.post('/auth/logout'),
  refresh: () => api.post('/auth/refresh'),
  profile: () => api.get('/auth/profile'),
  updateProfile: (data: any) => api.put('/auth/profile', data),
  changePassword: (data: any) => api.put('/auth/password', data),
  uploadAvatar: async (file: File) => {
    const token = api.getToken();
    const formData = new FormData();
    formData.append('avatar', file);

    const headers: HeadersInit = {
      'Accept': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}/auth/avatar`, {
      method: 'POST',
      headers,
      body: formData,
    });

    let data;
    try {
      data = await response.json();
    } catch (e) {
      const text = await response.text();
      throw new Error(`Erreur ${response.status}: ${text || response.statusText}`);
    }

    if (!response.ok) {
      const errorMessage = data?.message || data?.error || `Erreur ${response.status}: ${response.statusText}`;
      if (data?.errors) {
        const firstError = Object.values(data.errors)[0];
        const detailedError = Array.isArray(firstError) ? firstError[0] : firstError;
        throw new Error(detailedError || errorMessage);
      }
      throw new Error(errorMessage);
    }

    return data;
  },
};

export const sessionsAPI = {
  list: (params?: any) => api.get('/sessions', params),
  get: (id: number | string) => api.get(`/sessions/${id}`),
  create: (data: any) => api.post('/sessions', data),
  update: (id: number | string, data: any) =>
    api.put(`/sessions/${id}`, data),
  delete: (id: number | string) => api.delete(`/sessions/${id}`),
  join: (id: number | string) => api.post(`/sessions/${id}/rejoindre`),
  statistics: () => api.get('/sessions/statistiques/global'),
  prochaine: () => api.get('/sessions', { statut: 'programmee', tri: 'date_heure_debut', ordre: 'asc', limite: 1 }),
  recentes: (params?: any) => api.get('/sessions', { statut: 'terminee', tri: 'date_heure_debut', ordre: 'desc', limite: 5, ...params }),
};

export const coursAPI = {
  list: (params?: any) => api.get('/cours', params),
  get: (id: number | string) => api.get(`/cours/${id}`),
  create: (data: any) => api.post('/cours', data),
  update: (id: number | string, data: any) =>
    api.put(`/cours/${id}`, data),
  delete: (id: number | string) => api.delete(`/cours/${id}`),
  // Leçons
  lecons: (coursId: number | string, params?: any) => api.get(`/cours/${coursId}/lecons`, params),
  createLecon: async (coursId: number | string, formData: FormData) => {
    const token = api.getToken();
    const response = await fetch(`${API_URL}/cours/${coursId}/lecons`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
      body: formData,
    });

    let data;
    try {
      data = await response.json();
    } catch (e) {
      const text = await response.text();
      throw new Error(`Erreur ${response.status}: ${text || response.statusText}`);
    }

    if (!response.ok) {
      const errorMessage = data?.error || data?.message || `Erreur ${response.status}: ${response.statusText}`;
      const error = new Error(errorMessage);
      (error as any).response = { data, status: response.status };
      throw error;
    }

    return data;
  },
};

export const leconsAPI = {
  get: (id: number | string) => api.get(`/lecons/${id}`),
  update: async (id: number | string, formData: FormData) => {
    const token = api.getToken();
    const response = await fetch(`${API_URL}/lecons/${id}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'X-HTTP-Method-Override': 'PUT',
      },
      body: formData,
    });

    let data;
    try {
      data = await response.json();
    } catch (e) {
      const text = await response.text();
      throw new Error(`Erreur ${response.status}: ${text || response.statusText}`);
    }

    if (!response.ok) {
      const errorMessage = data?.error || data?.message || `Erreur ${response.status}: ${response.statusText}`;
      const error = new Error(errorMessage);
      (error as any).response = { data, status: response.status };
      throw error;
    }

    return data;
  },
  delete: (id: number | string) => api.delete(`/lecons/${id}`),
  reorder: (lecons: Array<{ id: number; ordre: number }>) => api.post('/lecons/reorder', { lecons }),
};

export const tuteursAPI = {
  list: (params?: any) => api.get('/tuteurs', params),
  get: (id: number | string) => api.get(`/tuteurs/${id}`),
  mesEleves: () => api.get('/tuteurs/mes-eleves/liste'),
  statistiquesNiveaux: () => api.get('/tuteurs/statistiques/niveaux'),
};

export const reservationsAPI = {
  list: (params?: any) => api.get('/reservations', params),
  get: (id: number | string) => api.get(`/reservations/${id}`),
  create: (data: any) => api.post('/reservations', data),
  confirm: (id: number | string) =>
    api.put(`/reservations/${id}/confirmer`),
  cancel: (id: number | string) =>
    api.put(`/reservations/${id}/annuler`),
  payer: (reservationId: number | string, data: { methode_paiement: string; numero_telephone?: string }) =>
    api.post(`/reservations/${reservationId}/paiement`, data),
};

export const ressourcesAPI = {
  list: (params?: any) => api.get('/ressources', params),
  get: (id: number | string) => api.get(`/ressources/${id}`),
  create: (data: any, file?: File) => {
    if (file) {
      return api.uploadFile('/ressources', file, data);
    }
    return api.post('/ressources', data);
  },
  update: (id: number | string, data: any, file?: File) => {
    if (file) {
      return api.uploadFile(`/ressources/${id}`, file, data, 'PUT');
    }
    return api.put(`/ressources/${id}`, data);
  },
  delete: (id: number | string) => api.delete(`/ressources/${id}`),
  download: (id: number | string) =>
    `${API_URL}/ressources/${id}/telecharger?token=${api.getToken()}`,
};

export const evaluationsAPI = {
  list: (params?: any) => api.get('/evaluations', params),
  get: (id: number | string) => api.get(`/evaluations/${id}`),
  create: (data: any) => api.post('/evaluations', data),
  update: (id: number | string, data: any) =>
    api.put(`/evaluations/${id}`, data),
  delete: (id: number | string) => api.delete(`/evaluations/${id}`),
};

export const paiementsAPI = {
  list: (params?: any) => api.get('/paiements', params),
  get: (id: number | string) => api.get(`/paiements/${id}/statut`),
  create: (data: any) => api.post('/paiements', data),
  exportRevenus: (format: 'csv' | 'pdf' = 'csv') =>
    api.get('/paiements/export/revenus', { format }),
  commissions: (params?: any) => api.get('/paiements/commissions', params),
};

export const adminAPI = {
  dashboard: () => api.get('/admin/dashboard'),
  users: (params?: any) => api.get('/admin/utilisateurs', params),
  statistics: (params?: any) => api.get('/admin/statistiques', params),
  export: (type: string, format: string = 'csv') =>
    api.post(`/admin/export/${type}`, { format }),
  toggleUserStatus: (userId: number | string) =>
    api.post(`/admin/utilisateurs/${userId}/toggle-statut`),
  updateUser: (userId: number | string, data: { actif?: boolean; role?: string }) =>
    api.put(`/admin/utilisateurs/${userId}`, data),
  // Gestion des tuteurs en attente
  tuteursEnAttente: (params?: any) => api.get('/admin/tuteurs/en-attente', params),
  voirTuteur: (tuteurId: number | string) => api.get(`/admin/tuteurs/${tuteurId}`),
  telechargerCV: async (tuteurId: number | string, nomFichier?: string) => {
    try {
      const token = api.getToken();
      const response = await fetch(`${API_URL}/admin/tuteurs/${tuteurId}/cv`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      });

      // Vérifier le type de contenu pour savoir si c'est une erreur JSON ou un fichier
      const contentType = response.headers.get('content-type') || '';
      
      if (!response.ok) {
        // Si c'est une erreur, essayer de lire le message d'erreur JSON
        if (contentType.includes('application/json')) {
          const error = await response.json();
          throw new Error(error.message || 'Erreur lors du téléchargement du CV');
        } else {
          throw new Error(`Erreur ${response.status}: ${response.statusText}`);
        }
      }

      // Récupérer le blob (le fichier)
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = nomFichier || 'cv.pdf';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      console.error('Erreur téléchargement CV:', error);
      throw error;
    }
  },
  telechargerPieceIdentite: async (tuteurId: number | string, nomFichier?: string) => {
    try {
      const token = api.getToken();
      const response = await fetch(`${API_URL}/admin/tuteurs/${tuteurId}/piece-identite`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      });

      // Vérifier le type de contenu pour savoir si c'est une erreur JSON ou un fichier
      const contentType = response.headers.get('content-type') || '';
      
      if (!response.ok) {
        // Si c'est une erreur, essayer de lire le message d'erreur JSON
        if (contentType.includes('application/json')) {
          const error = await response.json();
          throw new Error(error.message || 'Erreur lors du téléchargement de la pièce d\'identité');
        } else {
          throw new Error(`Erreur ${response.status}: ${response.statusText}`);
        }
      }

      // Récupérer le blob (le fichier)
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = nomFichier || 'piece_identite.pdf';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      console.error('Erreur téléchargement pièce d\'identité:', error);
      throw error;
    }
  },
  validerTuteur: (tuteurId: number | string, commentaire?: string) =>
    api.post(`/admin/tuteurs/${tuteurId}/valider`, { commentaire }),
  rejeterTuteur: (tuteurId: number | string, commentaire?: string) =>
    api.post(`/admin/tuteurs/${tuteurId}/rejeter`, { commentaire }),
};

export const referencesAPI = {
  matieres: () => api.get('/references/matieres'),
  niveaux: () => api.get('/references/niveaux'),
};

export const niveauxScolairesAPI = {
  list: (params?: any) => api.get('/niveaux-scolaires', params),
  get: (id: number | string) => api.get(`/niveaux-scolaires/${id}`),
  create: (data: any) => api.post('/niveaux-scolaires', data),
  update: (id: number | string, data: any) =>
    api.put(`/niveaux-scolaires/${id}`, data),
  delete: (id: number | string) => api.delete(`/niveaux-scolaires/${id}`),
  statistiques: () => api.get('/niveaux-scolaires/statistiques'),
};

export const disponibilitesAPI = {
  list: (params?: any) => api.get('/disponibilites', params),
  create: (data: any) => api.post('/disponibilites', data),
  update: (id: number | string, data: any) =>
    api.put(`/disponibilites/${id}`, data),
  delete: (id: number | string) => api.delete(`/disponibilites/${id}`),
  verifier: (tuteurId: number | string, dateHeure: string) =>
    api.get('/disponibilites/verifier', { tuteur_id: tuteurId, date_heure: dateHeure }),
};

export const messagesAPI = {
  conversations: () => api.get('/messages/conversations'),
  messages: (participantId: number | string) => api.get(`/messages/conversation/${participantId}`),
  send: (data: any) => api.post('/messages', data),
};

export const notificationsAPI = {
  list: (params?: any) => api.get('/notifications', params),
  unreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (notificationId: string) => api.post(`/notifications/${notificationId}/read`),
  markAllAsRead: () => api.post('/notifications/read-all'),
};

