import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { VideoContext } from '../../../contexts/VideoContext/VideoContext';
import * as youtubeService from '../../../services/youtube';
import './UploadForm.css';

function UploadForm({ videoId }) {
  const { videos } = useContext(VideoContext);
  const video = videos.find(v => v._id === videoId);
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    title: video?.title || '',
    description: video?.description || '',
    tags: video?.tags?.join(', ') || '',
    privacyStatus: 'private'
  });
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsUploading(true);
    setError('');
    
    try {
      await youtubeService.uploadVideo(videoId, {
        ...formData,
        tags: formData.tags.split(',').map(tag => tag.trim())
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  if (!video) return <div className="error-message">Video not found</div>;

  return (
    <div className="upload-form-container">
      <h2>Upload to YouTube</h2>
      <form onSubmit={handleSubmit} className="upload-form">
        <div className="form-group">
          <label>Title:</label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Description:</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows="4"
          />
        </div>

        <div className="form-group">
          <label>Tags (comma separated):</label>
          <input
            type="text"
            name="tags"
            value={formData.tags}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label>Privacy:</label>
          <select
            name="privacyStatus"
            value={formData.privacyStatus}
            onChange={handleChange}
          >
            <option value="private">Private</option>
            <option value="unlisted">Unlisted</option>
            <option value="public">Public</option>
          </select>
        </div>

        {error && <div className="error-message">{error}</div>}

        <button 
          type="submit" 
          disabled={isUploading} 
          className="upload-button"
        >
          {isUploading ? 'Uploading...' : 'Upload to YouTube'}
        </button>
      </form>
    </div>
  );
}

export default UploadForm;