import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import './VideoPreview.css';

const VideoPreview = ({ video, onDelete }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div 
      className="video-preview-card"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="video-thumbnail-container">
        <video 
          src={video.previewUrl} 
          className="video-thumbnail"
          muted
          loop
          playsInline
        />
        {isHovered && (
          <div className="video-overlay">
            <button className="play-button">▶</button>
          </div>
        )}
      </div>

      <div className="video-info">
        <h3 className="video-title">{video.title}</h3>
        <p className="video-description">{video.description.substring(0, 60)}...</p>
        <div className="video-meta">
          <span className="video-date">
            Created: {new Date(video.createdAt).toLocaleDateString()}
          </span>
          <span className="video-duration">
            {Math.floor(video.duration / 60)}:{String(video.duration % 60).padStart(2, '0')}
          </span>
        </div>
      </div>

      <div className="video-actions">
        <Link 
          to={`/upload/${video._id}`} 
          className="action-button upload-button"
        >
          Upload
        </Link>
        <button 
          onClick={() => onDelete(video._id)} 
          className="action-button delete-button"
        >
          Delete
        </button>
      </div>
    </div>
  );
};

export default VideoPreview;