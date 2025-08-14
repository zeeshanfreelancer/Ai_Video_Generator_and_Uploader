import axios from 'axios';

// Vite uses import.meta.env instead of process.env
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});

// Request interceptor for auth token
api.interceptors.request.use((config) => {
  const user = JSON.parse(localStorage.getItem('user'));
  if (user?.token) {
    config.headers.Authorization = `Bearer ${user.token}`;
  }
  return config;
});

export const getAuthUrl = async () => {
  const response = await api.get('/youtube/auth-url');
  return response.data.url;
};

export const handleAuthCallback = async (code) => {
  const response = await api.post('/youtube/auth-callback', { code });
  return response.data;
};

export const getChannels = async () => {
  const response = await api.get('/youtube/channels');
  return response.data;
};

export const revokeAccess = async () => {
  await api.post('/youtube/revoke');
};

export const uploadVideo = async (videoId, metadata) => {
  const response = await api.post(`/youtube/upload/${videoId}`, metadata);
  return response.data;
};