import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext/AuthContext';
import { VideoProvider } from './contexts/VideoContext/VideoContext';
import PrivateRoute from './components/common/PrivateRoute/PrivateRoute';
import Header from './components/common/Header/Header';
import Home from './pages/Home/Home';
import Dashboard from './pages/Dashboard/Dashboard';
import Login from './components/auth/Login/Login';
import Register from './components/auth/Register/Register';
import VideoCreator from './components/videos/VideoCreator/VideoCreator';
import VideoList from './components/videos/VideoList/VideoList';
import VideoTemplates from './components/videos/VideoTemplates/VideoTemplates';
import UploadForm from './components/videos/UploadForm/UploadForm';
import Analytics from './components/dashboard/Analytics/Analytics';
import Settings from './pages/Settings/Settings';
import NotFound from './pages/NotFound/NotFound';
import './App.css';

function App() {
  return (
    <Router>
      <AuthProvider>
        <VideoProvider>
          <Header />
          <div className="app-container">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Protected Routes */}
              <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
              <Route path="/dashboard/create" element={<PrivateRoute><VideoCreator /></PrivateRoute>} />
              <Route path="/dashboard/videos" element={<PrivateRoute><VideoList /></PrivateRoute>} />
              <Route path="/dashboard/templates" element={<PrivateRoute><VideoTemplates /></PrivateRoute>} />
              <Route path="/dashboard/upload/:videoId" element={<PrivateRoute><UploadForm /></PrivateRoute>} />
              <Route path="/dashboard/analytics" element={<PrivateRoute><Analytics /></PrivateRoute>} />
              <Route path="/dashboard/settings" element={<PrivateRoute><Settings /></PrivateRoute>} />

              {/* 404 Not Found */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </VideoProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;