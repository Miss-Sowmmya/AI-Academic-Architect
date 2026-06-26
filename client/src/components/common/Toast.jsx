import React, { useState, useEffect } from 'react';

let toastFn = null;
export const toast = {
  success: (msg) => toastFn?.('success', msg),
  error:   (msg) => toastFn?.('error', msg),
  info:    (msg) => toastFn?.('info', msg),
  warn:    (msg) => toastFn?.('warn', msg),
};

const ICONS = { success: 'bi-check-circle-fill', error: 'bi-x-circle-fill', info: 'bi-info-circle-fill', warn: 'bi-exclamation-triangle-fill' };
const COLORS = { success: '#10B981', error: '#EF4444', info: '#6366F1', warn: '#F59E0B' };

const ToastContainer = () => {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    toastFn = (type, message) => {
      const id = Date.now();
      setToasts(prev => [...prev, { id, type, message }]);
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500);
    };
    return () => { toastFn = null; };
  }, []);

  return (
    <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8, minWidth: 280 }}>
      {toasts.map(t => (
        <div key={t.id} style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 10, padding: '10px 14px', boxShadow: '0 4px 12px rgba(0,0,0,.1)', display: 'flex', alignItems: 'center', gap: 10, animation: 'fadeIn .2s ease' }}>
          <i className={`bi ${ICONS[t.type]}`} style={{ color: COLORS[t.type], fontSize: 15, flexShrink: 0 }} />
          <span style={{ fontSize: 13, color: '#111827' }}>{t.message}</span>
          <button onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 0, fontSize: 14 }}>
            <i className="bi bi-x" />
          </button>
        </div>
      ))}
    </div>
  );
};

export default ToastContainer;
