import axios from 'axios';
import { User, AuthResponse, Interview, Message, CodeRun, RoomData } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refreshToken
          });
          
          const { accessToken } = response.data;
          localStorage.setItem('accessToken', accessToken);
          
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login';
        }
      }
    }
    
    return Promise.reject(error);
  }
);

export const authApi = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  signup: async (name: string, email: string, password: string, role: string): Promise<void> => {
    await api.post('/auth/signup', { name, email, password, role });
  },

  logout: async (): Promise<void> => {
    await api.post('/auth/logout');
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

export const interviewApi = {
  create: async (data: {
    title: string;
    intervieweeEmail: string;
    scheduledAt: string;
    durationMinutes: number;
    instructions?: string;
  }): Promise<Interview> => {
    const response = await api.post('/interviews', data);
    return response.data;
  },

  getAll: async (): Promise<Interview[]> => {
    const response = await api.get('/interviews');
    return response.data;
  },

  getById: async (id: string): Promise<Interview> => {
    const response = await api.get(`/interviews/${id}`);
    return response.data;
  },

  updateSchedule: async (id: string, data: {
    scheduledAt: string;
    durationMinutes?: number;
  }): Promise<Interview> => {
    const response = await api.put(`/interviews/${id}/schedule`, data);
    return response.data;
  },

  cancel: async (id: string): Promise<void> => {
    await api.delete(`/interviews/${id}`);
  },
};

export const roomApi = {
  join: async (roomToken: string): Promise<RoomData> => {
    const response = await api.post(`/rooms/${roomToken}/join`);
    return response.data;
  },

  getStatus: async (roomToken: string): Promise<any> => {
    const response = await api.get(`/rooms/${roomToken}/status`);
    return response.data;
  },
};

export const compileApi = {
  execute: async (data: {
    interviewId: string;
    language: string;
    sourceCode: string;
    stdin?: string;
  }): Promise<CodeRun> => {
    const response = await api.post('/compile', data);
    return response.data;
  },

  getHistory: async (interviewId: string): Promise<CodeRun[]> => {
    const response = await api.get(`/compile/history/${interviewId}`);
    return response.data;
  },
};

export const userApi = {
  searchInterviewees: async (query: string): Promise<User[]> => {
    const response = await api.get(`/users/search/interviewees?q=${encodeURIComponent(query)}`);
    return response.data;
  },
};

export default api;