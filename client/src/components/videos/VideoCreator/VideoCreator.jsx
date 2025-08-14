import { useState, useContext } from 'react';
import { VideoContext } from '../../../contexts/VideoContext/VideoContext';
import videoService from '../../../services/videos';
import Loader from '../../common/Loader/Loader';
import './VideoCreator.css';

function VideoCreator() {
  const { addVideo } = useContext(VideoContext);
  const [formData, setFormData] = useState({
    topic: '',
    style: 'educational',
    duration: 60
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsGenerating(true);
    
    try {
      setProgress('Generating script...');
      const videoData = await videoService.generateVideo(formData, (progress) => {
        setProgress(progress);
      });
      
      setPreviewUrl(videoData.previewUrl);
      addVideo(videoData);
      setProgress('Video generated successfully!');
    } catch (error) {
      setProgress(`Error: ${error.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="video-creator">
      <h2>Create New Video</h2>
      <form onSubmit={handleSubmit} className="video-form">
        <div className="form-group">
          <label>Video Topic:</label>
          <input
            type="text"
            name="topic"
            value={formData.topic}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Style:</label>
          <select name="style" value={formData.style} onChange={handleChange}>
            <option value="educational">Educational</option>
            <option value="entertaining">Entertaining</option>
            <option value="professional">Professional</option>
          </select>
        </div>

        <div className="form-group">
          <label>Duration (seconds):</label>
          <input
            type="number"
            name="duration"
            min="30"
            max="600"
            value={formData.duration}
            onChange={handleChange}
          />
        </div>

        <button 
          type="submit" 
          disabled={isGenerating} 
          className="generate-button"
        >
          {isGenerating ? <Loader size="small" /> : 'Generate Video'}
        </button>
      </form>

      {progress && <div className="progress-message">{progress}</div>}

      {previewUrl && (
        <div className="video-preview">
          <h3>Video Preview</h3>
          <video controls src={previewUrl} className="video-player" />
        </div>
      )}
    </div>
  );
}

export default VideoCreator;