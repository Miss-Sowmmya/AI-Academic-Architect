import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const NAV = [
  { section: 'Workspace' },
  { to: '/dashboard',      icon: 'bi-grid-1x2',       label: 'Dashboard' },
  { to: '/wizard',         icon: 'bi-magic',           label: 'Graduate Wizard' },
  { to: '/pipeline',       icon: 'bi-cpu',             label: 'AI Pipeline' },
  { to: '/curriculum',     icon: 'bi-journals',        label: 'Curriculum' },
  { section: 'Intelligence' },
  { to: '/knowledge-graph',icon: 'bi-diagram-3',       label: 'Knowledge Graph' },
  { to: '/gap-analysis',   icon: 'bi-radar',           label: 'Gap Analysis' },
  { to: '/syllabus',       icon: 'bi-notebook',        label: 'Syllabus' },
  { to: '/timetable',      icon: 'bi-calendar-week',   label: 'Timetable' },
  { section: 'Management' },
  { to: '/students',       icon: 'bi-people',          label: 'Students' },
  { to: '/faculty',        icon: 'bi-person-badge',    label: 'Faculty' },
  { to: '/departments',    icon: 'bi-building',        label: 'Departments' },
  { section: 'Tools' },
  { to: '/copilot',        icon: 'bi-chat-dots',       label: 'AI Copilot' },
  { to: '/analytics',      icon: 'bi-bar-chart-line',  label: 'Analytics' },
  { to: '/settings',       icon: 'bi-gear',            label: 'Settings' },
];

const Sidebar = () => {
  const { user, logout } = useAuth();
  const { sidebarOpen, setSidebarOpen } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="d-md-none"
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.3)', zIndex: 99 }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`app-sidebar ${sidebarOpen ? 'open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="sidebar-logo-title">
            <i className="bi bi-mortarboard-fill me-2" style={{ color: '#374151' }} />
            Academic Architect
          </div>
          <div className="sidebar-logo-sub">AI-Powered Curriculum Design</div>
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1, paddingBottom: 8 }}>
          {NAV.map((item, i) =>
            item.section ? (
              <div key={i} className="sidebar-section-label">{item.section}</div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <i className={`bi ${item.icon}`} />
                <span>{item.label}</span>
              </NavLink>
            )
          )}
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          <div className="d-flex align-items-center gap-2">
            <div style={{ width: 30, height: 30, borderRadius: '50%', background: '#E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, color: '#374151', flexShrink: 0 }}>
              {initials}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name || 'User'}</div>
              <div style={{ fontSize: 10.5, color: '#6B7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.role || 'dean'}</div>
            </div>
            <button className="btn-icon" onClick={handleLogout} title="Logout">
              <i className="bi bi-box-arrow-right" style={{ fontSize: 14 }} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
