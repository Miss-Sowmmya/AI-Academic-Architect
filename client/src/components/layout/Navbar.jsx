import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

const TITLES = {
  '/dashboard':      { title: 'Dashboard',        sub: 'Platform overview' },
  '/wizard':         { title: 'Graduate Wizard',   sub: 'Configure target graduate profile' },
  '/pipeline':       { title: 'AI Pipeline',       sub: 'Generating academic architecture' },
  '/curriculum':     { title: 'Curriculum',        sub: 'Subject structure and design' },
  '/knowledge-graph':{ title: 'Knowledge Graph',   sub: 'Subject dependency mapping' },
  '/gap-analysis':   { title: 'Gap Analysis',      sub: 'Skill gaps and industry alignment' },
  '/syllabus':       { title: 'Syllabus',          sub: 'Unit-wise course content' },
  '/timetable':      { title: 'Timetable',         sub: 'Optimized schedule' },
  '/copilot':        { title: 'AI Copilot',        sub: 'Intelligent academic assistant' },
  '/analytics':      { title: 'Analytics',         sub: 'Academic health metrics' },
  '/students':       { title: 'Students',          sub: 'Student management' },
  '/faculty':        { title: 'Faculty',           sub: 'Faculty management' },
  '/departments':    { title: 'Departments',       sub: 'Department management' },
  '/settings':       { title: 'Settings',          sub: 'Account and preferences' },
};

const Navbar = () => {
  const { toggleSidebar, activeProgram } = useTheme();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const meta = TITLES[location.pathname] || { title: 'Academic Architect', sub: '' };

  return (
    <header className="app-topbar">
      {/* Mobile hamburger */}
      <button className="btn-icon d-md-none me-2" onClick={toggleSidebar}>
        <i className="bi bi-list" />
      </button>

      {/* Title */}
      <div className="me-auto">
        <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>{meta.title}</span>
        {activeProgram && (
          <span style={{ fontSize: 12, color: '#6B7280', marginLeft: 8 }}>
            / {activeProgram.name}
          </span>
        )}
        {meta.sub && (
          <div style={{ fontSize: 11.5, color: '#6B7280', marginTop: 1 }}>{meta.sub}</div>
        )}
      </div>

      {/* Search */}
      <div className="d-none d-lg-flex align-items-center me-2" style={{ position: 'relative' }}>
        <i className="bi bi-search" style={{ position: 'absolute', left: 10, color: '#9CA3AF', fontSize: 13 }} />
        <input
          type="text"
          className="form-input-clean"
          placeholder="Search…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ paddingLeft: 30, width: 220, fontSize: 12.5 }}
        />
      </div>

      {/* New Curriculum */}
      <button className="btn-primary-custom btn-sm-custom me-2 d-none d-sm-inline-flex" onClick={() => navigate('/wizard')}>
        <i className="bi bi-plus-lg" />
        New Curriculum
      </button>

      {/* Icons */}
      <button className="btn-icon me-1" title="Notifications">
        <i className="bi bi-bell" />
      </button>

      {/* Avatar */}
      <div
        style={{ width: 30, height: 30, borderRadius: '50%', background: '#374151', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, color: '#fff', cursor: 'pointer', flexShrink: 0 }}
        onClick={() => navigate('/settings')}
        title={user?.name}
      >
        {(user?.name || 'U').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
      </div>
    </header>
  );
};

export default Navbar;
