import React from 'react';

const LoadingSpinner = ({ size = 'md', text = 'Loading...', fullPage = false }) => {
  const sz = size === 'sm' ? 20 : size === 'lg' ? 44 : 30;
  const bw = size === 'sm' ? 2 : size === 'lg' ? 4 : 3;

  const spinner = (
    <div className="text-center">
      <div style={{ width: sz, height: sz, border: `${bw}px solid #E5E7EB`, borderTopColor: '#374151', borderRadius: '50%', animation: 'spin .7s linear infinite', display: 'inline-block' }} />
      {text && <p className="mt-2 mb-0" style={{ fontSize: 12.5, color: '#6B7280' }}>{text}</p>}
    </div>
  );

  if (fullPage) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {spinner}
      </div>
    );
  }
  return spinner;
};

export default LoadingSpinner;
