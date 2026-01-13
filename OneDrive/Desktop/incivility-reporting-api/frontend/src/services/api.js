import axios from 'axios';
import { config } from '../config/index.js';
import { authService } from './auth.js';
import { showToast } from '../utils/toast.js';
import i18next, { t } from 'i18next';

// Create axios instance
const api = axios.create({
  baseURL: config.apiBaseUrl,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 30000
});

// Request interceptor - Add auth token
api.interceptors.request.use(
  (config) => {
    const token = authService.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Add current language to Accept-Language header
    config.headers['Accept-Language'] = i18next.language || 'fr';
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors and token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 Unauthorized
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Try to refresh token
        const refreshToken = authService.getRefreshToken();
        if (refreshToken) {
          const response = await axios.post(
            `${config.apiBaseUrl}/auth/refresh`,
            { refresh_token: refreshToken }
          );
          
          const { access_token } = response.data;
          authService.setAccessToken(access_token);
          
          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${access_token}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed, logout user
        authService.logout();
        window.location.href = '/auth/login';
        return Promise.reject(refreshError);
      }
    }

    // Handle other errors
    const message = error.response?.data?.message || error.message || t('common.errors.generic');
    
    if (error.response?.status === 403) {
      showToast(t('common.errors.unauthorized'), 'error');
    } else if (error.response?.status === 404) {
      showToast(t('common.errors.notFound'), 'error');
    } else if (error.response?.status >= 500) {
      showToast(t('common.errors.serverError'), 'error');
    } else {
      showToast(message, 'error');
    }

    return Promise.reject(error);
  }
);

export { api };

// API service methods
export const apiService = {
  // Auth endpoints
  auth: {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    verifyEmail: (data) => api.post('/auth/verify-email', data),
    resendVerification: (data) => api.post('/auth/resend-verification', data),
    refreshToken: (refreshToken) => api.post('/auth/refresh', { refresh_token: refreshToken })
  },

  // Officials auth
  officials: {
    login: (data) => api.post('/officials/authenticate', data),
    setPassword: (data) => api.post('/officials/set-password', data),
    setHomeMunicipality: (data) => api.post('/officials/set-home-municipality', data),
    verifyCode: (data) => api.post('/officials/verify-code', data),
    completeSetup: (data) => api.post('/officials/complete-setup', data)
  },
  // Officials self-service
  officialsSelf: {
    me: () => api.get('/officials/me')
  },
  
  // Officials management (mayor actions)
  officialsAdmin: {
    invite: (data) => api.post('/officials/invite', data)
  },

  // Reports endpoints
  reports: {
    create: (data) => api.post('/reports', data),
    getAll: (params) => api.get('/reports', { params }),
    getById: (caseId) => api.get(`/reports/${caseId}`),
    getMine: () => api.get('/reports/me'),
    getNearby: (params) => api.get('/reports/nearby', { params }),
    getCategories: () => api.get('/reports/public/categories'),
    getPublicMunicipalities: () => api.get('/reports/public/municipalities'),
    confirm: (caseId, data) => api.post(`/reports/${caseId}/confirm`, data),
    getHeatmap: (params) => api.get('/reports/heatmap', { params }),
    	getPublicStatuses: () => api.get('/reports/public/statuses'),
    getStatistics: (params) => api.get('/reports/statistics', { params }),
    getMyValidations: () => api.get('/reports/citizen/my-validations'),
    getMyComments: () => api.get('/reports/citizen/my-comments'),
    getPublicMunicipalities: () => api.get('/reports/public/municipalities')
  },

  // Citizen endpoints
  citizen: {
    getStats: () => api.get('/reports/citizen/stats'),
    getNotifications: () => api.get('/citizen/notifications')
  },

  // Mayor endpoints
  mayor: {
    // Map frontend calls to implemented backend endpoints and return parsed data
    getStats: async (params = {}) => {
      const resp = await api.get('/mayors/stats', { params });
      const data = resp.data || resp;
      return {
        stats: {
          total_reports: data.stats?.total_reports || 0,
          active_incidents: data.stats?.active_incidents || 0,
          resolved_count: data.stats?.resolved_count || 0,
          avg_resolution_hours: data.stats?.avg_resolution_hours || 0
        },
        raw: data
      };
    },
    getRecentReports: async (params = { per_page: 100, page: 1 }) => {
      // Use the lightweight recent endpoint which includes `is_boosted` and `manual_priority_boost`
      const resp = await api.get('/mayors/reports/recent', { params });
      const data = resp.data || resp;
      return { reports: data.reports || [], pagination: data.pagination || {} };
    },
    getAISuggestions: async () => {
      const resp = await api.get('/mayors/analytics/details', { params: { include_suggestions: true } });
      const data = resp.data || resp;
      return { suggestions: data.suggestions || [] };
    },
    getBudget: async () => {
      const resp = await api.get('/mayors/budget');
      const data = resp.data || resp;
      const budgets = data.budgets || [];
      // compute a legacy `budget` summary object for backwards compatibility with the dashboard
      const total_spent = budgets.reduce((s, b) => s + (b.spent || 0), 0);
      const total_remaining = (data.total_budget || 0) - (data.total_allocated || 0);
      return {
        total_budget: data.total_budget || 0,
        total_allocated: data.total_allocated || 0,
        total_budget_last_updated: data.total_budget_last_updated,
        budgets: budgets,
        // legacy shaped summary expected by older UI components
        budget: {
          total: data.total_budget || 0,
          used: total_spent,
          remaining: total_remaining
        }
      };
    },
    incrementOverallBudget: (amount) => api.post('/mayors/budget/overall', { amount }),
    getBudgetAnalytics: async () => {
      const resp = await api.get('/mayors/budget/analytics');
      const data = resp.data || resp;
      return data;
    },
    getBudgetHistory: async () => {
      const resp = await api.get('/mayors/budget/history');
      const data = resp.data || resp;
      return data;
    },
    getBudgetTimeseries: async (params = {}) => {
      const resp = await api.get('/mayors/budget/analytics/timeseries', { params });
      const data = resp.data || resp;
      return data;
    },
    boostPriority: (reportId, data) => api.post(`/mayors/reports/${reportId}/boost-priority`, data),
    updateDepartmentBudget: (deptKey, data) => api.put(`/mayors/budget/departments/${deptKey}`, data),
    incrementDepartmentBudget: (deptKey, amount) => api.post(`/mayors/budget/departments/${deptKey}/increment`, { amount }),
    getDepartmentBudgetAlerts: (deptKey) => api.get(`/mayors/budget/departments/${deptKey}/alerts`),
    getPendingApprovals: async () => {
      // Resource request approvals removed from API
      return { approvals: [], summary: {} };
    },
    getDashboard: (params) => api.get('/mayors/dashboard', { params }),
    getAnalytics: (params) => api.get('/mayors/analytics/details', { params }),
    getReports: (params) => api.get('/mayors/reports', { params }),
    getReportDetails: (reportId) => api.get(`/mayors/reports/${reportId}`),
    getResources: (params) => api.get('/mayors/resources', { params }),
    updateResource: (resourceId, data) => api.put(`/mayors/resources/${resourceId}`, data),
    allocateResources: (data) => api.post('/mayors/resources/allocate', data),
    getRequests: (params) => Promise.reject(new Error('Resource requests disabled')),
    approveRequest: (requestId, data) => Promise.reject(new Error('Resource requests disabled')),
    denyRequest: (requestId, data) => Promise.reject(new Error('Resource requests disabled'))
  },

  // Department Head endpoints
  deptHead: {
    getStats: async (params = {}) => {
      const resp = await api.get('/dept-heads/stats', { params });
      const data = resp.data || resp;
      return {
        stats: {
          total_reports: data.stats?.total_reports || 0,
          active_incidents: data.stats?.active_incidents || 0,
          resolved_count: data.stats?.resolved_count || 0,
          avg_resolution_hours: data.stats?.avg_resolution_hours || 0
        },
        raw: data
      };
    },
    getIncidents: async (params = {}) => {
      const resp = await api.get('/dept-heads/incidents', { params });
      const data = resp.data || resp;
      return { incidents: data.incidents || [], count: data.count || 0 };
    },
    getIncidentDetails: (caseId) => api.get(`/dept-heads/incidents/${caseId}`),
    assignIncident: (caseId, data) => api.post(`/dept-heads/incidents/${caseId}/assign`, data),
    updateIncidentStatus: (caseId, data) => api.patch(`/dept-heads/incidents/${caseId}/status`, data),
    getAvailableWorkers: () => api.get('/dept-heads/workers'),
    assignWorkerToIncident: (caseId, data) => api.post(`/dept-heads/incidents/${caseId}/assign`, data),
    getWorkers: async () => {
      const resp = await api.get('/dept-heads/workers');
      const data = resp.data || resp;
      return { workers: data.workers || [], count: data.count || 0 };
    },
    getResources: async () => {
      const resp = await api.get('/dept-heads/resources');
      const data = resp.data || resp;
      return { resources: data.resources || [], count: data.count || 0 };
    },
    getResourceAllocations: async () => {
      const resp = await api.get('/dept-heads/resource-allocations');
      const data = resp.data || resp;
      return { resources: data.resources || [], count: data.count || 0 };
    },
    getAnalytics: (params) => api.get('/dept-heads/analytics/department', { params }),
    getResourceRequests: async (params = {}) => {
      // Resource requests removed — return empty set
      return { requests: [], count: 0 };
    }
  },
  // Create resource requests
  deptHeadCreate: {
    createResourceRequest: (data) => Promise.reject(new Error('Resource requests disabled'))
  },

  // Worker endpoints
  worker: {
    getStats: async (params = {}) => {
      const resp = await api.get('/workers/stats', { params });
      const data = resp.data || resp;
      return { stats: data.stats || data };
    },
    getTasks: () => api.get('/workers/tasks'),
    getTaskDetails: (caseId) => api.get(`/workers/tasks/${caseId}`),
    updateTask: (caseId, data) => {
      // Route updates to the correct worker endpoints
      // If marking completed or providing completion photos -> submit resolution
      if (data && (data.status === 'completed' || data.completion_photos || data.completionPhotos)) {
        return api.post(`/workers/tasks/${caseId}/resolution`, data);
      }
      // If updating status -> use PATCH on the status endpoint
      if (data && data.status) {
        return api.patch(`/workers/tasks/${caseId}/status`, data);
      }
      // Fallback: attempt PATCH on task detail
      return api.patch(`/workers/tasks/${caseId}`, data);
    },
    updateTaskStatus: (caseId, data) => api.patch(`/workers/tasks/${caseId}/status`, data),
    submitResolution: (caseId, data) => api.post(`/workers/tasks/${caseId}/resolution`, data)
  },

  // Municipality data
  municipalities: {
    // Backend exposes public municipalities at /reports/public/municipalities
    getAll: () => api.get('/reports/public/municipalities')
  },

  // Categories
  categories: {
    getAll: () => api.get('/reports/public/categories')
  }
};

export default apiService;
