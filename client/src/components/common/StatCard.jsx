import React from 'react';

const StatCard = ({ label, value, delta, deltaType = 'success', icon, color = '#374151', suffix = '' }) => (
  <div className="kpi-card">
    <div className="d-flex align-items-start justify-content-between">
      <div className="kpi-label">{label}</div>
      {icon && (
        <div style={{ width: 32, height: 32, borderRadius: 8, background: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <i className={`bi ${icon}`} style={{ fontSize: 15, color }} />
        </div>
      )}
    </div>
    <div className="kpi-value" style={{ color }}>
      {value}<span style={{ fontSize: 16, color: '#6B7280', fontWeight: 400 }}>{suffix}</span>
    </div>
    {delta && (
      <div className={`kpi-delta ${deltaType === 'warn' ? 'warn' : deltaType === 'err' ? 'err' : ''}`}>
        {delta}
      </div>
    )}
  </div>
);

export default StatCard;
