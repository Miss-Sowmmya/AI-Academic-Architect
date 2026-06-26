import React, { useState, useEffect, useCallback } from 'react';
import { facultyService, departmentService } from '../services';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ConfirmModal from '../components/common/ConfirmModal';
import ToastContainer, { toast } from '../components/common/Toast';

const DESIGNATIONS = ['Professor', 'Associate Professor', 'Assistant Professor', 'Senior Lecturer', 'Lecturer', 'Visiting Faculty', 'Adjunct Faculty', 'Industry Expert', 'Research Scholar'];
const SPECIALIZATIONS = ['Machine Learning', 'Deep Learning', 'Computer Vision', 'NLP', 'Data Science', 'Cloud Computing', 'DevOps', 'Cybersecurity', 'Software Engineering', 'Algorithms', 'Database Systems', 'Computer Networks', 'Mathematics', 'Artificial Intelligence', 'IoT', 'Blockchain'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const emptyForm = { name: '', employeeId: '', email: '', phone: '', department: '', departmentId: '', designation: 'Assistant Professor', specialization: [], maxWeeklyHours: 18, experienceTotal: 0, experienceTeaching: 0, experienceIndustry: 0, joiningDate: '' };

const FacultyManagementPage = () => {
  const [faculty, setFaculty] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters] = useState({ departmentId: '', designation: '', search: '' });
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0 });
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [workloadData, setWorkloadData] = useState(null);
  const [activeTab, setActiveTab] = useState('list');

  const loadFaculty = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: pagination.limit };
      if (filters.departmentId) params.departmentId = filters.departmentId;
      if (filters.designation) params.designation = filters.designation;
      const res = await facultyService.getAll(params);
      setFaculty(res.data.data.faculty || []);
      setPagination(prev => ({ ...prev, total: res.data.data.pagination?.total || 0 }));
    } catch { toast.error('Failed to load faculty.'); }
    finally { setLoading(false); }
  }, [filters, pagination.page]);

  useEffect(() => { loadFaculty(); }, [loadFaculty]);

  useEffect(() => {
    departmentService.getAll({ limit: 50 }).then(r => setDepartments(r.data.data.departments || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!filters.departmentId) return;
    facultyService.getWorkloadAnalytics(filters.departmentId)
      .then(r => setWorkloadData(r.data.data.analytics))
      .catch(() => {});
  }, [filters.departmentId]);

  const openCreate = () => { setForm(emptyForm); setEditTarget(null); setShowModal(true); };
  const openEdit = (f) => {
    setForm({
      name: f.name, employeeId: f.employeeId, email: f.email, phone: f.phone || '',
      department: f.department, departmentId: f.departmentId?._id || f.departmentId || '',
      designation: f.designation, specialization: f.specialization || [],
      maxWeeklyHours: f.maxWeeklyHours || 18,
      experienceTotal: f.experienceYears?.total || 0, experienceTeaching: f.experienceYears?.teaching || 0,
      experienceIndustry: f.experienceYears?.industry || 0,
      joiningDate: f.joiningDate ? f.joiningDate.slice(0, 10) : '',
    });
    setEditTarget(f);
    setShowModal(true);
  };

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const toggleSpec = (spec) => {
    setForm(f => ({
      ...f,
      specialization: f.specialization.includes(spec)
        ? f.specialization.filter(s => s !== spec)
        : [...f.specialization, spec],
    }));
  };

  const save = async () => {
    if (!form.name || !form.employeeId || !form.email || !form.departmentId) {
      toast.warn('Name, Employee ID, email, and department are required.');
      return;
    }
    setSaving(true);
    try {
      const dept = departments.find(d => d._id === form.departmentId);
      const payload = {
        name: form.name, employeeId: form.employeeId, email: form.email, phone: form.phone,
        department: form.department || dept?.name || '', departmentId: form.departmentId,
        designation: form.designation, specialization: form.specialization,
        maxWeeklyHours: parseInt(form.maxWeeklyHours),
        experienceYears: { total: parseInt(form.experienceTotal) || 0, teaching: parseInt(form.experienceTeaching) || 0, industry: parseInt(form.experienceIndustry) || 0, research: 0 },
        joiningDate: form.joiningDate || undefined,
      };
      if (editTarget) {
        await facultyService.update(editTarget._id, payload);
        toast.success('Faculty updated.');
      } else {
        await facultyService.create(payload);
        toast.success('Faculty created.');
      }
      setShowModal(false);
      loadFaculty();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed.'); }
    finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await facultyService.delete(deleteTarget._id);
      toast.success('Faculty deleted.');
      setShowDeleteModal(false);
      setDeleteTarget(null);
      if (selectedFaculty?._id === deleteTarget._id) setSelectedFaculty(null);
      loadFaculty();
    } catch { toast.error('Delete failed.'); }
    finally { setDeleting(false); }
  };

  const filtered = faculty.filter(f =>
    !filters.search || f.name.toLowerCase().includes(filters.search.toLowerCase()) || f.employeeId.toLowerCase().includes(filters.search.toLowerCase())
  );

  const UTIL_COLOR = (pct) => pct > 100 ? '#EF4444' : pct >= 50 ? '#10B981' : '#F59E0B';

  return (
    <>
      <ToastContainer />
      <PageHeader
        title="Faculty"
        subtitle={`${pagination.total} faculty members`}
        actions={<button className="btn-primary-custom" onClick={openCreate}><i className="bi bi-plus-lg" />Add Faculty</button>}
      />

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #E5E7EB', marginBottom: 16 }}>
        {[{ id: 'list', label: 'Faculty List' }, { id: 'workload', label: 'Workload Analytics' }].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{ padding: '10px 16px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, fontWeight: activeTab === tab.id ? 500 : 400, color: activeTab === tab.id ? '#111827' : '#6B7280', borderBottom: activeTab === tab.id ? '2px solid #374151' : '2px solid transparent', marginBottom: -1 }}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="card p-3 mb-3" style={{ borderRadius: 10 }}>
        <div className="row g-2">
          <div className="col-md-4">
            <input className="form-input-clean" placeholder="Search name or employee ID…" value={filters.search} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))} />
          </div>
          <div className="col-md-3">
            <select className="form-input-clean" value={filters.departmentId} onChange={e => setFilters(f => ({ ...f, departmentId: e.target.value }))}>
              <option value="">All Departments</option>
              {departments.map(d => <option key={d._id} value={d._id}>{d.shortName} — {d.name}</option>)}
            </select>
          </div>
          <div className="col-md-3">
            <select className="form-input-clean" value={filters.designation} onChange={e => setFilters(f => ({ ...f, designation: e.target.value }))}>
              <option value="">All Designations</option>
              {DESIGNATIONS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div className="col-md-2">
            <button className="btn-ghost-custom w-100 justify-content-center" onClick={() => setFilters({ departmentId: '', designation: '', search: '' })}>
              <i className="bi bi-x-circle" />Clear
            </button>
          </div>
        </div>
      </div>

      {loading && <LoadingSpinner fullPage />}

      {!loading && activeTab === 'list' && (
        <div className="row g-3">
          <div className={selectedFaculty ? 'col-lg-8' : 'col-12'}>
            <div className="card" style={{ borderRadius: 10 }}>
              {filtered.length === 0
                ? <EmptyState icon="bi-person-badge" title="No faculty found" subtitle="Add faculty members to get started."
                    action={<button className="btn-primary-custom btn-sm-custom" onClick={openCreate}><i className="bi bi-plus-lg" />Add Faculty</button>} />
                : (
                  <div style={{ overflowX: 'auto' }}>
                    <table className="table-clean">
                      <thead><tr><th>Faculty</th><th>Designation</th><th>Specialization</th><th>Load</th><th>Utilization</th><th /></tr></thead>
                      <tbody>
                        {filtered.map(f => (
                          <tr key={f._id} style={{ cursor: 'pointer' }} onClick={() => setSelectedFaculty(f)}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                                <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, color: '#374151', flexShrink: 0 }}>
                                  {f.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 500, fontSize: 13 }}>{f.name}</div>
                                  <div style={{ fontSize: 11, color: '#9CA3AF' }}>{f.employeeId}</div>
                                </div>
                              </div>
                            </td>
                            <td style={{ fontSize: 12.5 }}>{f.designation}</td>
                            <td>
                              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                                {(f.specialization || []).slice(0, 2).map(s => <span key={s} className="badge-soft badge-indigo" style={{ fontSize: 10.5 }}>{s}</span>)}
                                {f.specialization?.length > 2 && <span style={{ fontSize: 10.5, color: '#9CA3AF' }}>+{f.specialization.length - 2}</span>}
                              </div>
                            </td>
                            <td style={{ fontSize: 12.5 }}>{f.currentWeeklyHours || 0}/{f.maxWeeklyHours || 18} hrs</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                                <div className="progress-thin" style={{ width: 60 }}>
                                  <div className="fill" style={{ width: `${Math.min(100, f.utilizationPercent || 0)}%`, background: UTIL_COLOR(f.utilizationPercent) }} />
                                </div>
                                <span style={{ fontSize: 11.5, color: UTIL_COLOR(f.utilizationPercent), fontWeight: 500 }}>{f.utilizationPercent || 0}%</span>
                              </div>
                            </td>
                            <td>
                              <div className="d-flex gap-1" onClick={e => e.stopPropagation()}>
                                <button className="btn-icon" onClick={() => openEdit(f)}><i className="bi bi-pencil" style={{ fontSize: 13 }} /></button>
                                <button className="btn-icon" onClick={() => { setDeleteTarget(f); setShowDeleteModal(true); }}><i className="bi bi-trash" style={{ fontSize: 13, color: '#EF4444' }} /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              }
            </div>
          </div>

          {selectedFaculty && (
            <div className="col-lg-4">
              <div className="card p-3" style={{ borderRadius: 10 }}>
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div style={{ fontSize: 14, fontWeight: 600 }}>Faculty Profile</div>
                  <button className="btn-icon" onClick={() => setSelectedFaculty(null)}><i className="bi bi-x" /></button>
                </div>
                <div style={{ textAlign: 'center', marginBottom: 14 }}>
                  <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#374151', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 700, color: '#fff', margin: '0 auto 8px' }}>
                    {selectedFaculty.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{selectedFaculty.name}</div>
                  <div style={{ fontSize: 12, color: '#6B7280' }}>{selectedFaculty.designation}</div>
                </div>
                {[
                  { label: 'Employee ID', value: selectedFaculty.employeeId },
                  { label: 'Email', value: selectedFaculty.email },
                  { label: 'Department', value: selectedFaculty.department },
                  { label: 'Teaching Exp.', value: `${selectedFaculty.experienceYears?.teaching || 0} years` },
                  { label: 'Weekly Load', value: `${selectedFaculty.currentWeeklyHours || 0}/${selectedFaculty.maxWeeklyHours || 18} hrs` },
                  { label: 'Utilization', value: `${selectedFaculty.utilizationPercent || 0}%` },
                  { label: 'Status', value: selectedFaculty.status },
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #F9FAFB', fontSize: 12.5 }}>
                    <span style={{ color: '#6B7280' }}>{item.label}</span>
                    <span style={{ fontWeight: 500 }}>{item.value || '—'}</span>
                  </div>
                ))}
                {selectedFaculty.specialization?.length > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontSize: 11, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 6 }}>Specializations</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {selectedFaculty.specialization.map(s => <span key={s} className="badge-soft badge-indigo" style={{ fontSize: 10.5 }}>{s}</span>)}
                    </div>
                  </div>
                )}
                {selectedFaculty.assignedSubjects?.filter(s => s.isCurrent)?.length > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontSize: 11, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 6 }}>Current Subjects</div>
                    {selectedFaculty.assignedSubjects.filter(s => s.isCurrent).map((s, i) => (
                      <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid #F9FAFB', fontSize: 12 }}>
                        <span style={{ fontWeight: 500 }}>{s.subjectName}</span>
                        <span style={{ fontSize: 11, color: '#9CA3AF', marginLeft: 6 }}>{s.type} · {s.hoursPerWeek}h/w</span>
                      </div>
                    ))}
                  </div>
                )}
                <button className="btn-ghost-custom btn-sm-custom w-100 justify-content-center mt-3" onClick={() => openEdit(selectedFaculty)}>
                  <i className="bi bi-pencil" />Edit Profile
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {!loading && activeTab === 'workload' && (
        <div className="card p-4" style={{ borderRadius: 10 }}>
          {!workloadData
            ? <EmptyState icon="bi-bar-chart" title="Select a department" subtitle="Choose a department filter to see workload analytics." />
            : (
              <>
                <div className="row g-3 mb-4">
                  {[
                    { label: 'Total Faculty', value: workloadData.summary?.totalFaculty || 0 },
                    { label: 'Avg Utilization', value: `${workloadData.summary?.avgUtilizationPercent || 0}%` },
                    { label: 'Overloaded', value: workloadData.summary?.overloadedCount || 0, color: '#EF4444' },
                    { label: 'Underutilized', value: workloadData.summary?.underutilizedCount || 0, color: '#F59E0B' },
                  ].map(item => (
                    <div className="col-6 col-md-3" key={item.label}>
                      <div className="kpi-card">
                        <div className="kpi-label">{item.label}</div>
                        <div className="kpi-value" style={{ color: item.color || '#111827' }}>{item.value}</div>
                      </div>
                    </div>
                  ))}
                </div>
                {workloadData.overloaded?.length > 0 && (
                  <div className="alert-danger-custom mb-3">
                    <i className="bi bi-exclamation-triangle-fill" style={{ flexShrink: 0 }} />
                    <span><strong>Overloaded:</strong> {workloadData.overloaded.map(f => f.name).join(', ')}</span>
                  </div>
                )}
                <table className="table-clean">
                  <thead><tr><th>Faculty</th><th>Designation</th><th>Assigned</th><th>Maximum</th><th>Utilization</th><th>Status</th></tr></thead>
                  <tbody>
                    {filtered.map(f => {
                      const pct = f.utilizationPercent || 0;
                      return (
                        <tr key={f._id}>
                          <td style={{ fontWeight: 500, fontSize: 13 }}>{f.name}</td>
                          <td style={{ fontSize: 12 }}>{f.designation}</td>
                          <td>{f.currentWeeklyHours || 0} hrs</td>
                          <td>{f.maxWeeklyHours || 18} hrs</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div className="progress-thin" style={{ width: 80 }}>
                                <div className="fill" style={{ width: `${Math.min(100, pct)}%`, background: UTIL_COLOR(pct) }} />
                              </div>
                              <span style={{ fontSize: 12, fontWeight: 500, color: UTIL_COLOR(pct) }}>{pct}%</span>
                            </div>
                          </td>
                          <td>
                            <span className={`badge-soft ${pct > 100 ? 'badge-danger' : pct >= 50 ? 'badge-success' : 'badge-warning'}`}>
                              {pct > 100 ? 'Overloaded' : pct >= 50 ? 'Optimal' : 'Underutilized'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </>
            )
          }
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 1050, overflowY: 'auto', padding: '20px 0', display: 'flex', alignItems: 'flex-start', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: '100%', maxWidth: 600, margin: '0 16px' }}>
            <div className="d-flex align-items-center justify-content-between mb-4">
              <div style={{ fontSize: 15, fontWeight: 600 }}>{editTarget ? 'Edit Faculty' : 'Add Faculty'}</div>
              <button className="btn-icon" onClick={() => setShowModal(false)}><i className="bi bi-x-lg" /></button>
            </div>
            <div className="row g-3">
              <div className="col-md-6"><label className="form-label-clean">Full Name *</label><input name="name" className="form-input-clean" value={form.name} onChange={handle} /></div>
              <div className="col-md-6"><label className="form-label-clean">Employee ID *</label><input name="employeeId" className="form-input-clean" value={form.employeeId} onChange={handle} /></div>
              <div className="col-md-6"><label className="form-label-clean">Email *</label><input name="email" type="email" className="form-input-clean" value={form.email} onChange={handle} /></div>
              <div className="col-md-6"><label className="form-label-clean">Phone</label><input name="phone" className="form-input-clean" value={form.phone} onChange={handle} /></div>
              <div className="col-md-6"><label className="form-label-clean">Department *</label>
                <select name="departmentId" className="form-input-clean" value={form.departmentId}
                  onChange={e => { const d = departments.find(x => x._id === e.target.value); setForm(f => ({ ...f, departmentId: e.target.value, department: d?.name || '' })); }}>
                  <option value="">Select department…</option>
                  {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                </select>
              </div>
              <div className="col-md-6"><label className="form-label-clean">Designation</label>
                <select name="designation" className="form-input-clean" value={form.designation} onChange={handle}>
                  {DESIGNATIONS.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div className="col-md-4"><label className="form-label-clean">Max Hrs/Week</label><input name="maxWeeklyHours" type="number" className="form-input-clean" value={form.maxWeeklyHours} onChange={handle} min={0} max={40} /></div>
              <div className="col-md-4"><label className="form-label-clean">Total Exp (yrs)</label><input name="experienceTotal" type="number" className="form-input-clean" value={form.experienceTotal} onChange={handle} min={0} /></div>
              <div className="col-md-4"><label className="form-label-clean">Teaching Exp</label><input name="experienceTeaching" type="number" className="form-input-clean" value={form.experienceTeaching} onChange={handle} min={0} /></div>
              <div className="col-12">
                <label className="form-label-clean">Specializations</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {SPECIALIZATIONS.map(s => (
                    <span key={s} className={`chip ${form.specialization.includes(s) ? 'selected' : ''}`} onClick={() => toggleSpec(s)}>{s}</span>
                  ))}
                </div>
              </div>
            </div>
            <div className="d-flex justify-content-end gap-2 mt-4">
              <button className="btn-ghost-custom" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary-custom" onClick={save} disabled={saving}>
                {saving ? <><div className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} />Saving…</> : (editTarget ? 'Update' : 'Add Faculty')}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal show={showDeleteModal} title="Delete Faculty" message={`Delete "${deleteTarget?.name}"? This cannot be undone.`} onConfirm={confirmDelete} onCancel={() => { setShowDeleteModal(false); setDeleteTarget(null); }} confirmText="Delete" loading={deleting} />
    </>
  );
};

export default FacultyManagementPage;
