import React from 'react';
import './Analytics.css';

const Analytics = ({ channelStats }) => {
  return (
    <div className="analytics-container">
      <h2>Channel Analytics</h2>
      
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Views</h3>
          <p className="stat-value">{channelStats?.totalViews || 0}</p>
        </div>
        
        <div className="stat-card">
          <h3>Subscribers</h3>
          <p className="stat-value">{channelStats?.subscribers || 0}</p>
        </div>
        
        <div className="stat-card">
          <h3>Total Videos</h3>
          <p className="stat-value">{channelStats?.totalVideos || 0}</p>
        </div>
      </div>

      <div className="chart-container">
        <h3>Views Over Time</h3>
        <div className="chart-placeholder">
          {/* In a real app, you would integrate a charting library here */}
          <p>Views chart will appear here</p>
        </div>
      </div>
    </div>
  );
};

export default Analytics;