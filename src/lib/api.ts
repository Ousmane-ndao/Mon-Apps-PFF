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

      const data = await response.json();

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
        
        throw new Error(data.message || 'Une erreur est survenue');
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
    additionalData?: Record<string, any>
  ): Promise<T> {
    const token = this.getToken();
    const formData = new FormData();
    
    formData.append('fichier', file);
    
    if (additionalData) {
      Object.keys(additionalData).forEach(key => {
        formData.append(key, additionalData[key]);
      });
    }

    const headers: HeadersInit = {
      'Accept': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Erreur lors de l\'upload');
    }

    return data;
  }
}

// Instance singleton du client API
export const api = new ApiClient(API_URL);

// Fonctions utilitaires pour les endpoints courants
export const authAPI = {
  register: (data: any) => api.post('/auth/register', data),
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  logout: () => api.post('/auth/logout'),
  refresh: () => api.post('/auth/refresh'),
  profile: () => api.get('/auth/profile'),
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
      return api.uploadFile(`/ressources/${id}`, file, data);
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
};

export const adminAPI = {
  dashboard: () => api.get('/admin/dashboard'),
  users: (params?: any) => api.get('/admin/utilisateurs', params),
  statistics: (params?: any) => api.get('/admin/statistiques', params),
  export: (type: string, format: string = 'csv') =>
    api.post(`/admin/export/${type}`, { format }),
};

export const referencesAPI = {
  matieres: () => api.get('/references/matieres'),
  niveaux: () => api.get('/references/niveaux'),
};

export const messagesAPI = {
  conversations: () => api.get('/messages/conversations'),
  messages: (participantId: number | string) => api.get(`/messages/conversation/${participantId}`),
  send: (data: any) => api.post('/messages', data),
};

