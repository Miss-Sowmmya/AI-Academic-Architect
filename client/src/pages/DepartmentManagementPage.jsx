import React, { useState, useEffect, useCallback } from 'react';
import { departmentService, programService } from '../services';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ConfirmModal from '../components/common/ConfirmModal';
import StatCard from '../components/common/StatCard';
import ToastContainer, { toast } from '../components/common/Toast';

const INST_TYPES = ['Autonomous University', 'Affiliated College', 'Deemed University', 'IIT', 'NIT', 'Other'];
const ACCREDITATIONS = ['NBA', 'NAAC', 'ABET', 'None', 'Pending'];

const emptyForm = { name: '', shortName: '', code: '', institution: '', establishedYear: '', vision: '', mission: '' };

const DepartmentManagementPage = () => {
  const [departments, setDepartments] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectedDept, setSelectedDept] = useState(null);
  const [deptAnalytics, setDeptAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, pRes] = await Promise.all([
        departmentService.getAll({ limit: 50 }),
        programService.getAll({ limit: 50 }),
      ]);
      setDepartments(dRes.data.data.departments || []);
      setPrograms(pRes.data.data.programs || []);
    } catch { toast.error('Failed to load departments.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!selectedDept) return;
    setAnalyticsLoading(true);
    departmentService.getAnalytics(selectedDept._id)
      .then(r => setDeptAnalytics(r.data.data))
      .catch(() => setDeptAnalytics(null))
      .finally(() => setAnalyticsLoading(false));
  }, [selectedDept]);

  const openCreate = () => { setForm(emptyForm); setEditTarget(null); setShowModal(true); };
  const openEdit = (d) => {
    setForm({ name: d.name, shortName: d.shortName, code: d.code || '', institution: d.institution, establishedYear: d.establishedYear || '', vision: d.vision || '', mission: d.mission || '' });
    setEditTarget(d);
    setShowModal(true);
  };

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const save = async () => {
    if (!form.name || !form.shortName || !form.institution) {
      toast.warn('Name, short name, and institution are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, establishedYear: form.establishedYear ? parseInt(form.establishedYear) : undefined };
      if (editTarget) {
        await departmentService.update(editTarget._id, payload);
        toast.success('Department updated.');
      } else {
        await departmentService.create(payload);
        toast.success('Department created.');
      }
      setShowModal(false);
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed.'); }
    finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await departmentService.delete(deleteTarget._id);
      toast.success('Department deleted.');
      setShowDeleteModal(false);
      setDeleteTarget(null);
      if (selectedDept?._id === deleteTarget._id) setSelectedDept(null);
      load();
    } catch { toast.error('Delete failed.'); }
    finally { setDeleting(false); }
  };

  const syncCounts = async (dept) => {
    setSyncing(true);
    try {
      await departmentService.sync(dept._id);
      toast.success('Counts synced.');
      load();
    } catch { toast.error('Sync failed.'); }
    finally { setSyncing(false); }
  };

  const filtered = departments.filter(d =>
    !search || d.name.toLowerCase().includes(search.toLowerCase()) || d.shortName.toLowerCase().includes(search.toLowerCase())
  );

  const analytics = deptAnalytics?.analytics;

  return (
    <>
      <ToastContainer />
      <PageHeader
        title="Departments"
        subtitle={`${departments.length} departments across your institution`}
        actions={<button className="btn-primary-custom" onClick={openCreate}><i className="bi bi-plus-lg" />Add Department</button>}
      />

      <div className="row g-3">
        {/* Department list */}
        <div className={selectedDept ? 'col-lg-5' : 'col-12'}>
          {/* Search */}
          <div className="mb-3">
            <input className="form-input-clean" placeholder="Search departments…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          {loading && <LoadingSpinner fullPage />}

          {!loading && (
            filtered.length === 0
              ? <EmptyState icon="bi-building" title="No departments found" subtitle="Create your first department to get started."
                  action={<button className="btn-primary-custom btn-sm-custom" onClick={openCreate}><i className="bi bi-plus-lg" />Add Department</button>} />
              : (
                <div className="d-flex flex-column gap-3">
                  {filtered.map(dept => (
                    <div
                      key={dept._id}
                      className="card p-3"
                      style={{ borderRadius: 10, cursor: 'pointer', border: selectedDept?._id === dept._id ? '2px solid #374151' : '1px solid #E5E7EB', transition: 'all .15s' }}
                      onClick={() => setSelectedDept(dept)}
                    >
                      <div className="d-flex align-items-start justify-content-between">
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                            <div style={{ width: 34, height: 34, borderRadius: 8, background: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11.5, fontWeight: 700, color: '#374151', flexShrink: 0 }}>
                              {dept.shortName?.slice(0, 3)}
                            </div>
                            <div>
                              <div style={{ fontSize: 13.5, fontWeight: 600, color: '#111827' }}>{dept.name}</div>
                              <div style={{ fontSize: 11.5, color: '#9CA3AF' }}>{dept.institution}</div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: 14, marginTop: 8, flexWrap: 'wrap' }}>
                            {[
                              { icon: 'bi-journals', label: `${dept.programs?.length || 0} Programs` },
                              { icon: 'bi-person-badge', label: `${dept.facultyCount?.total || 0} Faculty` },
                              { icon: 'bi-people', label: `${dept.studentCount?.total || 0} Students` },
                            ].map(item => (
                              <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#6B7280' }}>
                                <i className={`bi ${item.icon}`} style={{ fontSize: 13 }} />{item.label}
                              </div>
                            ))}
                          </div>

                          {dept.metrics?.curriculumHealthScore > 0 && (
                            <div style={{ marginTop: 8 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                                <span style={{ fontSize: 11, color: '#9CA3AF' }}>Curriculum Health</span>
                                <span style={{ fontSize: 11, fontWeight: 500, color: '#374151' }}>{dept.metrics.curriculumHealthScore}/100</span>
                              </div>
                              <div className="progress-thin">
                                <div className="fill" style={{ width: `${dept.metrics.curriculumHealthScore}%`, background: dept.metrics.curriculumHealthScore >= 80 ? '#10B981' : '#F59E0B' }} />
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="d-flex gap-1 ms-2" onClick={e => e.stopPropagation()}>
                          <button className="btn-icon" onClick={() => syncCounts(dept)} title="Sync counts" disabled={syncing}>
                            <i className={`bi bi-arrow-repeat${syncing ? ' spin' : ''}`} style={{ fontSize: 13 }} />
                          </button>
                          <button className="btn-icon" onClick={() => openEdit(dept)}><i className="bi bi-pencil" style={{ fontSize: 13 }} /></button>
                          <button className="btn-icon" onClick={() => { setDeleteTarget(dept); setShowDeleteModal(true); }}><i className="bi bi-trash" style={{ fontSize: 13, color: '#EF4444' }} /></button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
          )}
        </div>

        {/* Analytics panel */}
        {selectedDept && (
          <div className="col-lg-7">
            <div className="card p-4" style={{ borderRadius: 10 }}>
              <div className="d-flex align-items-center justify-content-between mb-4">
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#111827' }}>{selectedDept.name}</div>
                  <div style={{ fontSize: 12.5, color: '#6B7280', marginTop: 2 }}>{selectedDept.institution} · Est. {selectedDept.establishedYear || '—'}</div>
                </div>
                <button className="btn-icon" onClick={() => setSelectedDept(null)}><i className="bi bi-x" /></button>
              </div>

              {analyticsLoading && <LoadingSpinner text="Loading analytics…" />}

              {!analyticsLoading && analytics && (
                <>
                  <div className="row g-2 mb-4">
                    <div className="col-6 col-md-3"><StatCard label="Programs" value={analytics.overview?.programCount || 0} icon="bi-journals" /></div>
                    <div className="col-6 col-md-3"><StatCard label="Faculty" value={analytics.overview?.facultyCount || 0} icon="bi-person-badge" /></div>
                    <div className="col-6 col-md-3"><StatCard label="Students" value={analytics.overview?.studentCount || 0} icon="bi-people" /></div>
                    <div className="col-6 col-md-3"><StatCard label="Health Score" value={analytics.departmentHealthScore || 0} suffix="/100" icon="bi-heart-pulse" color="#10B981" /></div>
                  </div>

                  {/* Curriculum Health */}
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 10 }}>Curriculum Health</div>
                    {[
                      { label: 'Avg Health Score', value: analytics.curriculumHealth?.averageHealthScore || 0, max: 100, color: '#374151' },
                      { label: 'Avg Industry Alignment', value: analytics.curriculumHealth?.averageIndustryAlignment || 0, max: 100, color: '#6366F1' },
                    ].map(item => (
                      <div key={item.label} style={{ marginBottom: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span style={{ fontSize: 12.5, color: '#374151' }}>{item.label}</span>
                          <span style={{ fontSize: 12.5, fontWeight: 500 }}>{item.value}/{item.max}</span>
                        </div>
                        <div className="progress-thin"><div className="fill" style={{ width: `${item.value}%`, background: item.color }} /></div>
                      </div>
                    ))}
                  </div>

                  {/* Programs */}
                  {selectedDept.programs?.length > 0 && (
                    <div style={{ marginBottom: 16 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 8 }}>Programs</div>
                      <div className="d-flex flex-column gap-2">
                        {selectedDept.programs.map((p, i) => (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: '#FAFAF9', borderRadius: 7, border: '1px solid #E5E7EB' }}>
                            <div style={{ fontSize: 12.5, fontWeight: 500 }}>{p.programName || p.degree}</div>
                            <span className={`badge-soft ${p.isActive ? 'badge-success' : 'badge-gray'}`}>{p.isActive ? 'Active' : 'Inactive'}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Key Insights */}
                  {analytics.keyInsights?.length > 0 && (
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 8 }}>Key Insights</div>
                      <div className="d-flex flex-column gap-2">
                        {analytics.keyInsights.map((ins, i) => (
                          <div key={i} className={`alert-${ins.type === 'critical' ? 'danger' : ins.type === 'warning' ? 'warn' : 'info'}-custom`} style={{ fontSize: 12.5 }}>
                            <i className={`bi ${ins.type === 'critical' ? 'bi-exclamation-triangle-fill' : ins.type === 'success' ? 'bi-check-circle-fill' : 'bi-info-circle'}`} style={{ flexShrink: 0 }} />
                            {ins.message}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {!analyticsLoading && !analytics && (
                <EmptyState icon="bi-bar-chart" title="No analytics available" subtitle="Add programs, faculty, and students to see department analytics." />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 1050, overflowY: 'auto', padding: '20px 0', display: 'flex', alignItems: 'flex-start', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: '100%', maxWidth: 540, margin: '0 16px' }}>
            <div className="d-flex align-items-center justify-content-between mb-4">
              <div style={{ fontSize: 15, fontWeight: 600 }}>{editTarget ? 'Edit Department' : 'Add Department'}</div>
              <button className="btn-icon" onClick={() => setShowModal(false)}><i className="bi bi-x-lg" /></button>
            </div>
            <div className="row g-3">
              <div className="col-12"><label className="form-label-clean">Department Name *</label><input name="name" className="form-input-clean" value={form.name} onChange={handle} placeholder="Department of Computer Science & Engineering" /></div>
              <div className="col-md-4"><label className="form-label-clean">Short Name *</label><input name="shortName" className="form-input-clean" value={form.shortName} onChange={handle} placeholder="CSE" /></div>
              <div className="col-md-4"><label className="form-label-clean">Code</label><input name="code" className="form-input-clean" value={form.code} onChange={handle} placeholder="CS" /></div>
              <div className="col-md-4"><label className="form-label-clean">Est. Year</label><input name="establishedYear" type="number" className="form-input-clean" value={form.establishedYear} onChange={handle} placeholder="1985" /></div>
              <div className="col-12"><label className="form-label-clean">Institution *</label><input name="institution" className="form-input-clean" value={form.institution} onChange={handle} placeholder="National Institute of Technology" /></div>
              <div className="col-12"><label className="form-label-clean">Vision</label><textarea name="vision" className="form-input-clean" style={{ minHeight: 64, resize: 'vertical' }} value={form.vision} onChange={handle} placeholder="Department vision statement…" /></div>
              <div className="col-12"><label className="form-label-clean">Mission</label><textarea name="mission" className="form-input-clean" style={{ minHeight: 64, resize: 'vertical' }} value={form.mission} onChange={handle} placeholder="Department mission statement…" /></div>
            </div>
            <div className="d-flex justify-content-end gap-2 mt-4">
              <button className="btn-ghost-custom" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary-custom" onClick={save} disabled={saving}>
                {saving ? <><div className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} />Saving…</> : (editTarget ? 'Update' : 'Add Department')}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal show={showDeleteModal} title="Delete Department" message={`Delete "${deleteTarget?.name}"? This cannot be undone.`} onConfirm={confirmDelete} onCancel={() => { setShowDeleteModal(false); setDeleteTarget(null); }} confirmText="Delete" loading={deleting} />
    </>
  );
};

export default DepartmentManagementPage;
