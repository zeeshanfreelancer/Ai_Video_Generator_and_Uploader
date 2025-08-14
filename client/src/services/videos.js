import axios from 'axios';

// Vite uses import.meta.env instead of process.env
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance with auth header
const api = axios.create({
  baseURL: API_URL,
  timeout: 10000, // 10 second timeout
});

// Add request interceptor to include token
api.interceptors.request.use((config) => {
  const user = JSON.parse(localStorage.getItem('user'));
  
  if (user?.token) {
    config.headers.Authorization = `Bearer ${user.token}`;
  }
  
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      console.error('API Error:', {
        status: error.response.status,
        message: error.response.data?.message || error.message,
      });
    }
    return Promise.reject(error);
  }
);

const generateVideo = async (data, onUploadProgress) => {
  const response = await api.post('/videos/generate', data, {
    onUploadProgress: (progressEvent) => {
      if (onUploadProgress) {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        onUploadProgress(`Uploading: ${percentCompleted}%`);
      }
    }
  });
  return response.data;
};

const getVideos = async () => {
  const response = await api.get('/videos');
  return response.data;
};

const getVideo = async (id) => {
  const response = await api.get(`/videos/${id}`);
  return response.data;
};

const updateVideo = async (id, data) => {
  const response = await api.put(`/videos/${id}`, data);
  return response.data;
};

const deleteVideo = async (id) => {
  await api.delete(`/videos/${id}`);
};

const uploadVideoFile = async (file, onUploadProgress) => {
  const formData = new FormData();
  formData.append('video', file);

  const response = await api.post('/videos/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    onUploadProgress: (progressEvent) => {
      if (onUploadProgress) {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        onUploadProgress(percentCompleted);
      }
    }
  });
  
  return response.data;
};

const getVideoTemplates = async () => {
  const response = await api.get('/videos/templates');
  return response.data;
};

export default {
  generateVideo,
  getVideos,
  getVideo,
  updateVideo,
  deleteVideo,
  uploadVideoFile,
  getVideoTemplates
};