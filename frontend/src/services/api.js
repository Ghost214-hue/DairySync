import axios from 'axios';
import toast from 'react-hot-toast';

// Vite uses import.meta.env instead of process.env
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost/farm-management-system/backend/api';

// Create axios instance
const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor to add token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor for error handling
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
            toast.error('Session expired. Please login again.');
        }
        return Promise.reject(error);
    }
);

// Auth API
export const authAPI = {
    register: (data) => api.post('/auth/register.php', data),
    login: (data) => api.post('/auth/login.php', data),
    logout: () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('currentFarm');
    },
};

// Farm API
export const farmAPI = {
    create: (data) => api.post('/farms/create.php', data),
    get: (id) => api.get(`/farms/get.php?id=${id}`),
    update: (id, data) => api.put(`/farms/update.php?id=${id}`, data),
    switch: (id) => {
        localStorage.setItem('currentFarm', id);
        return Promise.resolve({ data: { success: true } });
    },
};

// Herd API
export const herdAPI = {
    list: (farmId, params = {}) => {
        const queryParams = new URLSearchParams({ farm_id: farmId, ...params }).toString();
        return api.get(`/herds/list.php?${queryParams}`);
    },
    add: (data) => api.post('/herds/add.php', data),
    update: (id, data) => api.put(`/herds/update.php?id=${id}`, data),
    delete: (id) => api.delete(`/herds/delete.php?id=${id}`),
    details: (id) => api.get(`/herds/details.php?id=${id}`),
};

// Milk API
export const milkAPI = {
    record: (data) => api.post('/milk/record.php', data),
    getSessions: (farmId, date) => api.get(`/milk/sessions.php?farm_id=${farmId}&date=${date}`),
    getAnalytics: (farmId, period = 'week') => api.get(`/milk/analytics.php?farm_id=${farmId}&period=${period}`),
    getSessionSummary: (farmId, date, time) => api.get(`/milk/session-summary.php?farm_id=${farmId}&date=${date}&time=${time}`),
};

// Health API
export const healthAPI = {
    getRecords: (animalId) => api.get(`/health/records.php?animal_id=${animalId}`),
    addRecord: (data) => api.post('/health/add.php', data),
    getAlerts: (farmId) => api.get(`/health/alerts.php?farm_id=${farmId}`),
};

export const DashboardAPI = {
    getSummary: (farmId) => api.get(`/dashboard/summary.php?farm_id=${farmId}`),
    getTrends: (farmId) => api.get(`/dashboard/trends.php?farm_id=${farmId}`),
};

export const staffAPI = {
    list: (farmId) => api.get(`/staff/list.php?farm_id=${farmId}`),
    add: (data) => api.post('/staff/add.php', data),
    update: (id, data) => api.put(`/staff/update.php?id=${id}`, data),
    delete: (id) => api.delete(`/staff/delete.php?id=${id}`),
};

export const marketplaceAPI = {
    getPrices: (farmId) => api.get(`/market/prices.php?farm_id=${farmId}`),
    getTrends: (farmId) => api.get(`/market/trends.php?farm_id=${farmId}`),
};

export default api;