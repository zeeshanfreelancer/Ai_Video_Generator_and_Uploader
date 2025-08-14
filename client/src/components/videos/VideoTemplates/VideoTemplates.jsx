import React from 'react';
import './VideoTemplates.css';

const templates = [
  {
    id: 1,
    name: 'Educational',
    thumbnail: '/thumbnails/education.jpg',
    description: 'Perfect for tutorials and how-to videos',
    duration: 60,
    style: 'educational'
  },
  {
    id: 2,
    name: 'Product Review',
    thumbnail: '/thumbnails/review.jpg',
    description: 'Great for showcasing products and services',
    duration: 90,
    style: 'review'
  },
  {
    id: 3,
    name: 'News Update',
    thumbnail: '/thumbnails/news.jpg',
    description: 'Ideal for news segments and announcements',
    duration: 45,
    style: 'news'
  },
  {
    id: 4,
    name: 'Entertainment',
    thumbnail: '/thumbnails/entertainment.jpg',
    description: 'Fun and engaging content for viewers',
    duration: 120,
    style: 'entertainment'
  }
];

const VideoTemplates = ({ onSelectTemplate }) => {
  return (
    <div className="templates-container">
      <h2>Choose a Template</h2>
      <div className="templates-grid">
        {templates.map(template => (
          <div 
            key={template.id} 
            className="template-card"
            onClick={() => onSelectTemplate(template)}
          >
            <div className="template-thumbnail">
              <img 
                src={template.thumbnail} 
                alt={template.name} 
                className="thumbnail-image"
              />
            </div>
            <div className="template-info">
              <h3 className="template-name">{template.name}</h3>
              <p className="template-description">{template.description}</p>
              <div className="template-meta">
                <span className="template-duration">
                  {Math.floor(template.duration / 60)}:{String(template.duration % 60).padStart(2, '0')}
                </span>
                <span className="template-style">{template.style}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default VideoTemplates;