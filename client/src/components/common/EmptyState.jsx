import React from 'react';

const EmptyState = ({ icon = 'bi-inbox', title = 'Nothing here yet', subtitle, action }) => (
  <div className="empty-state">
    <div className="empty-state-icon"><i className={`bi ${icon}`} /></div>
    <div className="empty-state-title">{title}</div>
    {subtitle && <div className="empty-state-sub mb-3">{subtitle}</div>}
    {action}
  </div>
);

export default EmptyState;
