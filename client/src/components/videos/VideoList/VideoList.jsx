import React, { useContext } from 'react';
import { VideoContext } from '../../../contexts/VideoContext/VideoContext';
import VideoPreview from '../VideoPreview/VideoPreview';
import Loader from '../../common/Loader/Loader';
import EmptyState from '../../common/EmptyState/EmptyState';
import './VideoList.css';

const VideoList = () => {
  const { videos, loading, error, deleteVideo } = useContext(VideoContext);

  if (loading) {
    return <Loader />;
  }

  if (error) {
    return (
      <div className="error-container">
        <h3>Error loading videos</h3>
        <p>{error}</p>
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <EmptyState
        title="No Videos Yet"
        message="Create your first video to get started"
        actionText="Create Video"
        actionLink="/dashboard/create"
      />
    );
  }

  return (
    <div className="video-list-container">
      <div className="video-list-header">
        <h2>Your Videos</h2>
        <div className="video-count">{videos.length} video{videos.length !== 1 ? 's' : ''}</div>
      </div>

      <div className="video-list-grid">
        {videos.map(video => (
          <VideoPreview 
            key={video._id} 
            video={video} 
            onDelete={deleteVideo} 
          />
        ))}
      </div>
    </div>
  );
};

export default VideoList;