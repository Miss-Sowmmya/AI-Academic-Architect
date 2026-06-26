import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services';
import PageHeader from '../components/common/PageHeader';
import ToastContainer, { toast } from '../components/common/Toast';

const SettingsPage = () => {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    institution: user?.institution || '',
    designation: user?.designation || '',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  const handleProfile = e => setProfileForm(f => ({ ...f, [e.target.name]: e.target.value }));
  const handlePw = e => setPwForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const saveProfile = async () => {
    if (!profileForm.name.trim()) { toast.warn('Name is required.'); return; }
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile(profileForm);
      updateUser(res.data.data.user);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed.');
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async () => {
    if (!pwForm.currentPassword || !pwForm.newPassword) { toast.warn('All password fields are required.'); return; }
    if (pwForm.newPassword.length < 8) { toast.warn('New password must be at least 8 characters.'); return; }
    if (pwForm.newPassword !== pwForm.confirmPassword) { toast.warn('New passwords do not match.'); return; }
    setSavingPw(true);
    try {
      await authService.changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      toast.success('Password changed successfully.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed.');
    } finally {
      setSavingPw(false);
    }
  };

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  const TABS = [
    { id: 'profile', label: 'Profile', icon: 'bi-person' },
    { id: 'security', label: 'Security', icon: 'bi-shield-lock' },
    { id: 'about', label: 'About', icon: 'bi-info-circle' },
  ];

  return (
    <>
      <ToastContainer />
      <PageHeader title="Settings" subtitle="Manage your account, security, and preferences" />

      <div className="row g-3">
        {/* Sidebar tabs */}
        <div className="col-lg-3">
          <div className="card p-2" style={{ borderRadius: 10 }}>
            {TABS.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
                style={{ width: '100%', justifyContent: 'flex-start', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', borderRadius: 8, marginBottom: 2 }}>
                <i className={`bi ${tab.icon}`} style={{ fontSize: 15 }} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="col-lg-9">
          {/* Profile */}
          {activeTab === 'profile' && (
            <div className="card p-4" style={{ borderRadius: 10 }}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 20 }}>Profile Information</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24, padding: '16px 0', borderBottom: '1px solid #E5E7EB' }}>
                <div style={{ width: 60, height: 60, borderRadius: '50%', background: '#374151', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                  {initials}
                </div>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 600, color: '#111827' }}>{user?.name}</div>
                  <div style={{ fontSize: 13, color: '#6B7280', marginTop: 2 }}>{user?.email}</div>
                  <span className="badge-soft badge-indigo" style={{ marginTop: 4 }}>{user?.role}</span>
                </div>
              </div>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label-clean">Full Name</label>
                  <input name="name" className="form-input-clean" value={profileForm.name} onChange={handleProfile} />
                </div>
                <div className="col-12">
                  <label className="form-label-clean">Email</label>
                  <input className="form-input-clean" value={user?.email || ''} disabled style={{ background: '#F9FAFB', cursor: 'not-allowed' }} />
                  <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 4 }}>Email cannot be changed.</div>
                </div>
                <div className="col-md-6">
                  <label className="form-label-clean">Institution</label>
                  <input name="institution" className="form-input-clean" value={profileForm.institution} onChange={handleProfile} placeholder="National Institute of Technology" />
                </div>
                <div className="col-md-6">
                  <label className="form-label-clean">Designation</label>
                  <input name="designation" className="form-input-clean" value={profileForm.designation} onChange={handleProfile} placeholder="Dean of Academics" />
                </div>
              </div>
              <div className="d-flex justify-content-end mt-4">
                <button className="btn-primary-custom" onClick={saveProfile} disabled={savingProfile}>
                  {savingProfile ? <><div className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} />Saving…</> : <><i className="bi bi-check2" />Save Changes</>}
                </button>
              </div>
            </div>
          )}

          {/* Security */}
          {activeTab === 'security' && (
            <div className="card p-4" style={{ borderRadius: 10 }}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 20 }}>Change Password</div>
              <div style={{ maxWidth: 400 }}>
                <div className="mb-3">
                  <label className="form-label-clean">Current Password</label>
                  <input name="currentPassword" type="password" className="form-input-clean" value={pwForm.currentPassword} onChange={handlePw} placeholder="Enter current password" />
                </div>
                <div className="mb-3">
                  <label className="form-label-clean">New Password</label>
                  <input name="newPassword" type="password" className="form-input-clean" value={pwForm.newPassword} onChange={handlePw} placeholder="Minimum 8 characters" />
                </div>
                <div className="mb-4">
                  <label className="form-label-clean">Confirm New Password</label>
                  <input name="confirmPassword" type="password" className="form-input-clean" value={pwForm.confirmPassword} onChange={handlePw} placeholder="Repeat new password" />
                </div>
                {pwForm.newPassword && pwForm.confirmPassword && pwForm.newPassword !== pwForm.confirmPassword && (
                  <div className="alert-danger-custom mb-3">
                    <i className="bi bi-x-circle" style={{ flexShrink: 0 }} />Passwords do not match.
                  </div>
                )}
                <button className="btn-primary-custom" onClick={savePassword} disabled={savingPw}>
                  {savingPw ? <><div className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} />Updating…</> : <><i className="bi bi-shield-check" />Update Password</>}
                </button>
              </div>
              <div className="divider" />
              <div style={{ fontSize: 13, fontWeight: 500, color: '#111827', marginBottom: 10 }}>Account Details</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  { label: 'Account Created', value: user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—' },
                  { label: 'Last Login', value: user?.lastLogin ? new Date(user.lastLogin).toLocaleString() : '—' },
                  { label: 'Role', value: user?.role },
                  { label: 'Account Status', value: user?.isActive ? 'Active' : 'Inactive' },
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #F9FAFB', fontSize: 13 }}>
                    <span style={{ color: '#6B7280' }}>{item.label}</span>
                    <span style={{ fontWeight: 500 }}>{item.value || '—'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* About */}
          {activeTab === 'about' && (
            <div className="card p-4" style={{ borderRadius: 10 }}>
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>🎓</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#111827', marginBottom: 4 }}>AI Academic Architect</div>
                <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 16 }}>AI-Powered Curriculum Design Platform</div>
                <span className="badge-soft badge-indigo" style={{ fontSize: 12 }}>Version 1.0.0</span>
              </div>
              <div className="divider" />
              <div className="row g-3">
                {[
                  { label: 'Frontend', value: 'React.js 18 + Bootstrap 5' },
                  { label: 'Backend', value: 'Node.js + Express.js' },
                  { label: 'Database', value: 'MongoDB + Mongoose' },
                  { label: 'AI Engine', value: 'Google Gemini Pro' },
                  { label: 'Authentication', value: 'JWT + bcrypt' },
                  { label: 'Visualization', value: 'Chart.js + ReactFlow' },
                ].map(item => (
                  <div className="col-md-6" key={item.label}>
                    <div style={{ background: '#FAFAF9', borderRadius: 8, padding: '10px 14px', border: '1px solid #E5E7EB' }}>
                      <div style={{ fontSize: 11, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 2 }}>{item.label}</div>
                      <div style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>{item.value}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="divider" />
              <p style={{ fontSize: 12.5, color: '#9CA3AF', textAlign: 'center', margin: 0 }}>
                © {new Date().getFullYear()} AI Academic Architect · Built with Google Gemini AI
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default SettingsPage;
