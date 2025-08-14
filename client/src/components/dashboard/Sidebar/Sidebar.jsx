import React from 'react';
import { NavLink } from 'react-router-dom';
import './Sidebar.css';

const Sidebar = () => {
  return (
    <div className="sidebar">
      <nav className="sidebar-nav">
        <NavLink 
          to="/dashboard" 
          className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
        >
          <i className="icon-dashboard"></i>
          <span>Dashboard</span>
        </NavLink>
        
        <NavLink 
          to="/dashboard/videos" 
          className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
        >
          <i className="icon-videos"></i>
          <span>My Videos</span>
        </NavLink>
        
        <NavLink 
          to="/dashboard/analytics" 
          className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
        >
          <i className="icon-analytics"></i>
          <span>Analytics</span>
        </NavLink>
        
        <NavLink 
          to="/dashboard/settings" 
          className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
        >
          <i className="icon-settings"></i>
          <span>Settings</span>
        </NavLink>
      </nav>
      
      <div className="sidebar-footer">
        <div className="user-profile">
          <div className="avatar">U</div>
          <div className="user-info">
            <span className="username">User Name</span>
            <span className="user-email">user@example.com</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;