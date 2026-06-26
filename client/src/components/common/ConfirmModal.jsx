import React from 'react';

const ConfirmModal = ({ show, title = 'Confirm', message, onConfirm, onCancel, confirmText = 'Confirm', confirmVariant = 'danger', loading = false }) => {
  if (!show) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 1050, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: '100%', maxWidth: 400, boxShadow: '0 20px 40px rgba(0,0,0,.15)' }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: '#111827', marginBottom: 8 }}>{title}</div>
        <p style={{ fontSize: 13.5, color: '#6B7280', marginBottom: 20 }}>{message}</p>
        <div className="d-flex gap-2 justify-content-end">
          <button className="btn-ghost-custom btn-sm-custom" onClick={onCancel} disabled={loading}>Cancel</button>
          <button
            className="btn-sm-custom"
            style={{ background: confirmVariant === 'danger' ? '#EF4444' : '#374151', color: '#fff', border: 'none', borderRadius: 8, padding: '5px 14px', fontSize: 13, fontWeight: 500, cursor: loading ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />}
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
