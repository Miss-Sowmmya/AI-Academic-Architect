import React from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const AuthLayout = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return null;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  return (
    <div style={{ minHeight: '100vh', background: '#FAFAF9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: 440, padding: '0 16px' }}>
        <div className="text-center mb-4">
          <div style={{ fontSize: 22, fontWeight: 700, color: '#111827', letterSpacing: '-.3px' }}>
            <i className="bi bi-mortarboard-fill me-2" style={{ color: '#374151' }} />
            Academic Architect
          </div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>AI-Powered Curriculum Intelligence</div>
        </div>
        <div className="card border-0 shadow-sm" style={{ borderRadius: 12 }}>
          <div className="card-body p-4">
            <Outlet />
          </div>
        </div>
        <p className="text-center mt-4" style={{ fontSize: 11, color: '#9CA3AF' }}>
          © {new Date().getFullYear()} AI Academic Architect. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default AuthLayout;
