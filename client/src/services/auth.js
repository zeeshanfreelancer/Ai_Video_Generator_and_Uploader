import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add request interceptor for auth tokens
api.interceptors.request.use(
  (config) => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (user?.token) {
      config.headers.Authorization = `Bearer ${user.token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Helper function to handle errors
const handleError = (error) => {
  if (error.response) {
    // Server responded with a status code outside 2xx range
    const message = error.response.data?.message || 
                   error.response.statusText || 
                   'Request failed';
    throw new Error(message);
  } else if (error.request) {
    // Request was made but no response received
    throw new Error('Network error. Please check your connection.');
  } else {
    // Something happened in setting up the request
    throw new Error(error.message);
  }
};

export const register = async (userData) => {
  try {
    const response = await api.post('/auth/register', userData);
    
    // Store user data if token exists (even if verification is required)
    if (response.data.token) {
      localStorage.setItem('user', JSON.stringify({
        ...response.data,
        // Store additional flags from response
        requiresVerification: response.data.requiresVerification || false,
        isVerified: response.data.isVerified || false
      }));
    }

    return {
      success: true,
      ...response.data
    };
  } catch (error) {
    return handleError(error);
  }
};

export const login = async (credentials) => {
  try {
    const response = await api.post('/auth/login', credentials);

    if (response.data.token) {
      localStorage.setItem('user', JSON.stringify({
        ...response.data,
        requiresVerification: response.data.requiresVerification || false,
        isVerified: response.data.isVerified || false
      }));
    }

    return {
      success: true,
      ...response.data
    };
  } catch (error) {
    return handleError(error);
  }
};

export const logout = async () => {
  try {
    // Optional: Notify backend about logout
    await api.post('/auth/logout');
    localStorage.removeItem('user');
    return { success: true };
  } catch (error) {
    // Even if backend logout fails, clear local storage
    localStorage.removeItem('user');
    return handleError(error);
  }
};

export const getCurrentUser = async () => {
  try {
    const user = JSON.parse(localStorage.getItem('user'));
    
    if (user?.token) {
      // Verify token with backend
      const response = await api.get('/auth/me');
      return {
        ...response.data,
        token: user.token // Keep the original token
      };
    }
    return null;
  } catch (error) {
    localStorage.removeItem('user');
    return handleError(error);
  }
};

export const updateProfile = async (userData) => {
  try {
    const response = await api.put('/auth/profile', userData);

    // Update stored user if new token is provided
    if (response.data.token) {
      const user = JSON.parse(localStorage.getItem('user'));
      localStorage.setItem('user', JSON.stringify({
        ...user,
        ...response.data
      }));
    }

    return {
      success: true,
      ...response.data
    };
  } catch (error) {
    return handleError(error);
  }
};

export const changePassword = async (passwordData) => {
  try {
    const response = await api.put('/auth/password', passwordData);
    return {
      success: true,
      ...response.data
    };
  } catch (error) {
    return handleError(error);
  }
};

// Additional auth-related functions
export const verifyEmail = async (token) => {
  try {
    const response = await api.get(`/auth/verify-email/${token}`);
    return {
      success: true,
      ...response.data
    };
  } catch (error) {
    return handleError(error);
  }
};

export const resendVerificationEmail = async (email) => {
  try {
    const response = await api.post('/auth/resend-verification', { email });
    return {
      success: true,
      ...response.data
    };
  } catch (error) {
    return handleError(error);
  }
};

export const forgotPassword = async (email) => {
  try {
    const response = await api.post('/auth/forgot-password', { email });
    return {
      success: true,
      ...response.data
    };
  } catch (error) {
    return handleError(error);
  }
};

export const resetPassword = async (token, newPassword) => {
  try {
    const response = await api.post(`/auth/reset-password/${token}`, { 
      password: newPassword 
    });
    return {
      success: true,
      ...response.data
    };
  } catch (error) {
    return handleError(error);
  }
};