import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext/AuthContext';
import './Home.css';

const Home = () => {
  const { user } = useAuth();

  return (
    <div className="home-container">
      <section className="hero-section">
        <div className="hero-content">
          <h1>Automate Your YouTube Content</h1>
          <p>AI-powered video creation and publishing platform</p>
          <div className="cta-buttons">
            {user ? (
              <Link to="/dashboard" className="cta-button primary">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/register" className="cta-button primary">
                  Get Started
                </Link>
                <Link to="/login" className="cta-button secondary">
                  Login
                </Link>
              </>
            )}
          </div>
        </div>
        <div className="hero-image">
          <div className="video-placeholder"></div>
        </div>
      </section>

      <section className="features-section">
        <h2>Powerful Features</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">🎥</div>
            <h3>AI Video Generation</h3>
            <p>Create professional videos automatically with our AI technology</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">⏱️</div>
            <h3>Time Saving</h3>
            <p>Reduce video production time from hours to minutes</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>Analytics</h3>
            <p>Track your video performance and optimize your content</p>
          </div>
        </div>
      </section>

      <section className="testimonial-section">
        <h2>Trusted by Content Creators</h2>
        <div className="testimonial-card">
          <p className="testimonial-text">
            "This platform has revolutionized my content creation process. I can now produce 10x more videos with the same effort!"
          </p>
          <div className="testimonial-author">
            <div className="author-avatar">JD</div>
            <div className="author-info">
              <p className="author-name">John Doe</p>
              <p className="author-title">Tech YouTuber</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;