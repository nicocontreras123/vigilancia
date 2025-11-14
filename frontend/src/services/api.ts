import axios from 'axios';
import { API_URL } from '@env';

const api = axios.create({
  baseURL: API_URL || 'http://localhost:3000',
  timeout: 30000, // 30 seconds for stream operations
  headers: {
    'Content-Type': 'application/json',
  },
});

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

// Function to set the unauthorized callback
export const setUnauthorizedCallback = (callback: () => void) => {
  onUnauthorized = callback;
};

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    if (authToken) {
      config.headers.Authorization = `Bearer ${authToken}`;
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
      // Call the unauthorized callback to trigger logout
      if (onUnauthorized) {
        onUnauthorized();
      }
    }
    return Promise.reject(error);
  }
);

// Auth service
export const authService = {
  setToken: (token: string | null) => {
    authToken = token;
  },
  login: (email: string, password: string) => {
    return api.post('/api/auth/login', { email, password });
  },
  register: (email: string, password: string, name: string) => {
    return api.post('/api/auth/register', { email, password, name });
  },
  logout: () => {
    return api.post('/api/auth/logout');
  },
};

// Camera service
export const cameraService = {
  getAll: () => api.get('/api/cameras'),
  getById: (id: string) => api.get(`/api/cameras/${id}`),
  create: (data: any) => api.post('/api/cameras', data),
  update: (id: string, data: any) => api.put(`/api/cameras/${id}`, data),
  delete: (id: string) => api.delete(`/api/cameras/${id}`),
  startStream: (id: string) => api.post(`/api/cameras/${id}/stream/start`),
  stopStream: (id: string) => api.post(`/api/cameras/${id}/stream/stop`),
  getStreamStatus: (id: string) => api.get(`/api/cameras/${id}/stream/status`),
  controlFlash: (id: string, enabled: boolean) => api.post(`/api/cameras/${id}/flash`, { enabled }),
};

// Known persons service
export const personsService = {
  getAll: () => api.get('/api/persons'),
  getById: (id: string) => api.get(`/api/persons/${id}`),
  create: (data: any) => api.post('/api/persons', data),
  update: (id: string, data: any) => api.put(`/api/persons/${id}`, data),
  delete: (id: string) => api.delete(`/api/persons/${id}`),
  uploadPhotos: (personId: string, photos: FormData) => {
    return api.post(`/api/persons/${personId}/photos`, photos, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000, // 60 seconds for training
    });
  },
  deletePhoto: (personId: string, photoId: string) => {
    return api.delete(`/api/persons/${personId}/photos/${photoId}`);
  },
};

// Known pets service
export const petsService = {
  getAll: () => api.get('/api/pets'),
  getById: (id: string) => api.get(`/api/pets/${id}`),
  create: (data: any) => api.post('/api/pets', data),
  update: (id: string, data: any) => api.put(`/api/pets/${id}`, data),
  delete: (id: string) => api.delete(`/api/pets/${id}`),
  uploadPhoto: (petId: string, photo: FormData) => {
    return api.post(`/api/pets/${petId}/photos`, photo, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

// Detections service
export const detectionsService = {
  getAll: (params?: any) => api.get('/api/detections', { params }),
  getById: (id: string) => api.get(`/api/detections/${id}`),
  startDetection: (cameraId: string, intervalSeconds?: number) =>
    api.post(`/api/detections/${cameraId}/start`, { intervalSeconds }),
  stopDetection: (cameraId: string) =>
    api.post(`/api/detections/${cameraId}/stop`),
  getDetectionStatus: (cameraId: string) =>
    api.get(`/api/detections/${cameraId}/status`),
  getActiveSessions: () =>
    api.get('/api/detections/sessions/active'),
  checkMLHealth: () =>
    api.get('/api/detections/ml/health'),
};

// Notification service
export const notificationService = {
  registerDevice: (fcmToken: string, userId?: string) => {
    return api.post('/api/notifications/register', {
      fcmToken,
      userId: userId || 'default-user' // You should pass actual userId from auth context
    });
  },
  unregisterDevice: (fcmToken: string) => {
    return api.post('/api/notifications/unregister', { fcmToken });
  },
};

export default api;
