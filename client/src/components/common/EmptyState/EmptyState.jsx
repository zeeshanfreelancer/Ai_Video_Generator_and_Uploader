import React from 'react';
import { Link } from 'react-router-dom';
import './EmptyState.css';

const EmptyState = ({ title, message, actionText, actionLink }) => {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">🎥</div>
      <h3>{title}</h3>
      <p>{message}</p>
      {actionText && actionLink && (
        <Link to={actionLink} className="empty-state-action">
          {actionText}
        </Link>
      )}
    </div>
  );
};

export default EmptyState;