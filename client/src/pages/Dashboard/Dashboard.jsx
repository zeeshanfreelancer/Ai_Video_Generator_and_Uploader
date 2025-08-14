import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../../contexts/AuthContext/AuthContext';
import { VideoContext } from '../../contexts/VideoContext/VideoContext';
import VideoCreator from '../../components/videos/VideoCreator/VideoCreator';
import VideoList from '../../components/videos/VideoList/VideoList';
import './Dashboard.css';

function Dashboard() {
  const { user } = useContext(AuthContext);
  const { videos, loading } = useContext(VideoContext);

  return (
    <div className="dashboard">
      <h1>Welcome, {user?.name}</h1>
      
      <div className="dashboard-section">
        <h2>Create New Video</h2>
        <VideoCreator />
      </div>

      <div className="dashboard-section">
        <h2>Your Videos</h2>
        {loading ? (
          <p>Loading videos...</p>
        ) : videos.length > 0 ? (
          <VideoList videos={videos} />
        ) : (
          <p>No videos yet. Create your first video!</p>
        )}
      </div>
    </div>
  );
}

export default Dashboard;