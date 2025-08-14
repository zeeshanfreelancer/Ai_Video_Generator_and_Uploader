import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import * as youtubeService from '../services/youtube';

export default function useYouTubeAuth() {
  const { user } = useContext(AuthContext);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Check auth status on mount and when user changes
  useEffect(() => {
    if (user) {
      checkAuthStatus();
    }
  }, [user]);

  const checkAuthStatus = async () => {
    try {
      setLoading(true);
      const response = await youtubeService.getChannels();
      setChannels(response);
      setIsAuthenticated(response.length > 0);
      setError(null);
    } catch (err) {
      setError(err.message);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  const initiateAuth = async () => {
    try {
      setLoading(true);
      const authUrl = await youtubeService.getAuthUrl();
      // Redirect to YouTube OAuth page
      window.location.href = authUrl;
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAuthCallback = async (code) => {
    try {
      setLoading(true);
      await youtubeService.handleAuthCallback(code);
      await checkAuthStatus(); // Refresh auth status after successful callback
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const revokeAccess = async () => {
    try {
      setLoading(true);
      // You would typically call a backend endpoint to revoke access
      await youtubeService.revokeAccess();
      setIsAuthenticated(false);
      setChannels([]);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return {
    isAuthenticated,
    channels,
    loading,
    error,
    initiateAuth,
    handleAuthCallback,
    revokeAccess,
    checkAuthStatus
  };
}