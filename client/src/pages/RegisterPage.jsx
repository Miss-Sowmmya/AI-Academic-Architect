import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', institution: '', designation: '', role: 'dean' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setLoading(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h5 style={{ fontWeight: 600, color: '#111827', marginBottom: 4 }}>Create your account</h5>
      <p style={{ fontSize: 13, color: '#6B7280', marginBottom: 20 }}>Start designing AI-powered academic programs</p>
      {error && <div className="alert-danger-custom mb-3"><i className="bi bi-exclamation-circle" />{error}</div>}
      <form onSubmit={submit}>
        <div className="row g-2 mb-2">
          <div className="col-12">
            <label className="form-label-clean">Full Name</label>
            <input name="name" className="form-input-clean" placeholder="Dr. Jane Smith" value={form.name} onChange={handle} required />
          </div>
          <div className="col-12">
            <label className="form-label-clean">Email</label>
            <input name="email" type="email" className="form-input-clean" placeholder="you@institution.edu" value={form.email} onChange={handle} required />
          </div>
          <div className="col-12">
            <label className="form-label-clean">Password</label>
            <input name="password" type="password" className="form-input-clean" placeholder="Min. 8 characters" value={form.password} onChange={handle} required />
          </div>
          <div className="col-12">
            <label className="form-label-clean">Institution</label>
            <input name="institution" className="form-input-clean" placeholder="National Institute of Technology" value={form.institution} onChange={handle} />
          </div>
          <div className="col-md-6">
            <label className="form-label-clean">Designation</label>
            <input name="designation" className="form-input-clean" placeholder="Dean Academics" value={form.designation} onChange={handle} />
          </div>
          <div className="col-md-6">
            <label className="form-label-clean">Role</label>
            <select name="role" className="form-input-clean" value={form.role} onChange={handle}>
              <option value="admin">Admin</option>
              <option value="dean">Dean</option>
              <option value="faculty">Faculty</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>
        </div>
        <button type="submit" className="btn-primary-custom w-100 justify-content-center mt-2" disabled={loading}>
          {loading ? <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />Creating account…</> : 'Create Account'}
        </button>
      </form>
      <div className="divider" />
      <p className="text-center mb-0" style={{ fontSize: 13, color: '#6B7280' }}>
        Already have an account? <Link to="/login" style={{ color: '#374151', fontWeight: 500 }}>Sign In</Link>
      </p>
    </>
  );
};

export default RegisterPage;
