import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from '../components/common/Toast';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => setForm({ email: 'admin@aiarchitect.edu', password: 'Admin@1234' });

  return (
    <>
      <h5 style={{ fontWeight: 600, color: '#111827', marginBottom: 4 }}>Welcome back</h5>
      <p style={{ fontSize: 13, color: '#6B7280', marginBottom: 22 }}>Sign in to your Academic Architect account</p>

      {error && <div className="alert-danger-custom mb-3"><i className="bi bi-exclamation-circle" />{error}</div>}

      <form onSubmit={submit}>
        <div className="mb-3">
          <label className="form-label-clean">Email address</label>
          <input name="email" type="email" className="form-input-clean" placeholder="dean@institution.edu" value={form.email} onChange={handle} required autoFocus />
        </div>
        <div className="mb-4">
          <label className="form-label-clean">Password</label>
          <input name="password" type="password" className="form-input-clean" placeholder="Enter your password" value={form.password} onChange={handle} required />
        </div>
        <button type="submit" className="btn-primary-custom w-100 justify-content-center" disabled={loading}>
          {loading ? <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />Signing in…</> : 'Sign In'}
        </button>
      </form>

      <div className="text-center mt-3">
        <button onClick={fillDemo} style={{ background: 'none', border: 'none', fontSize: 12, color: '#6366F1', cursor: 'pointer', textDecoration: 'underline' }}>
          Use demo credentials
        </button>
      </div>

      <div className="divider" />
      <p className="text-center mb-0" style={{ fontSize: 13, color: '#6B7280' }}>
        Don't have an account? <Link to="/register" style={{ color: '#374151', fontWeight: 500 }}>Register</Link>
      </p>
    </>
  );
};

export default LoginPage;
