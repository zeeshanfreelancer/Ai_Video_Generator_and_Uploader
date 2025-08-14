import { createContext, useState, useEffect } from 'react';
import * as videoService from '../../services/videos';

export const VideoContext = createContext();

export function VideoProvider({ children }) {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const videoData = await videoService.getVideos();
        setVideos(videoData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchVideos();
  }, []);

  const addVideo = (newVideo) => {
    setVideos([...videos, newVideo]);
  };

  const updateVideo = (updatedVideo) => {
    setVideos(videos.map(video => 
      video._id === updatedVideo._id ? updatedVideo : video
    ));
  };

  const deleteVideo = async (videoId) => {
    try {
      await videoService.deleteVideo(videoId);
      setVideos(videos.filter(video => video._id !== videoId));
    } catch (err) {
      setError(err.message);
    }
  };

  const value = {
    videos,
    loading,
    error,
    addVideo,
    updateVideo,
    deleteVideo,
    setError
  };

  return (
    <VideoContext.Provider value={value}>
      {children}
    </VideoContext.Provider>
  );
}