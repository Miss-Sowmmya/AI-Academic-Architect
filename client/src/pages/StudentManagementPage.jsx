import React, { useState, useEffect, useCallback } from 'react';
import { studentService, programService, departmentService } from '../services';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ConfirmModal from '../components/common/ConfirmModal';
import ToastContainer, { toast } from '../components/common/Toast';

const GENDERS = ['male', 'female', 'other', 'prefer_not_to_say'];
const DEGREES = ['B.Tech', 'M.Tech', 'BCA', 'MCA', 'B.Sc', 'M.Sc', 'MBA', 'PhD', 'Diploma'];
const STATUSES = ['active', 'inactive', 'graduated', 'detained', 'transferred', 'dropped'];

const emptyForm = { name: '', registerNumber: '', email: '', phone: '', gender: 'male', dateOfBirth: '', degree: 'B.Tech', department: '', program: '', batchYear: new Date().getFullYear(), currentSemester: 1, section: 'A', admissionType: 'regular', programId: '', departmentId: '' };

const StudentManagementPage = () => {
  const [students, setStudents] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters] = useState({ programId: '', semester: '', section: '', status: 'active', search: '' });
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0 });
  const [selectedStudent, setSelectedStudent] = useState(null);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: pagination.limit };
      if (filters.programId) params.programId = filters.programId;
      if (filters.semester) params.semester = filters.semester;
      if (filters.section) params.section = filters.section;
      if (filters.status) params.status = filters.status;
      const res = await studentService.getAll(params);
      setStudents(res.data.data.students || []);
      setPagination(prev => ({ ...prev, total: res.data.data.pagination?.total || 0 }));
    } catch { toast.error('Failed to load students.'); }
    finally { setLoading(false); }
  }, [filters, pagination.page]);

  useEffect(() => { loadStudents(); }, [loadStudents]);

  useEffect(() => {
    Promise.all([programService.getAll({ limit: 50 }), departmentService.getAll({ limit: 50 })])
      .then(([pRes, dRes]) => {
        setPrograms(pRes.data.data.programs || []);
        setDepartments(dRes.data.data.departments || []);
      }).catch(() => {});
  }, []);

  const openCreate = () => { setForm(emptyForm); setEditTarget(null); setShowModal(true); };
  const openEdit = (s) => {
    setForm({ name: s.name, registerNumber: s.registerNumber, email: s.email || '', phone: s.phone || '', gender: s.gender || 'male', dateOfBirth: s.dateOfBirth ? s.dateOfBirth.slice(0, 10) : '', degree: s.degree || 'B.Tech', department: s.department || '', program: s.program || '', batchYear: s.batchYear, currentSemester: s.currentSemester, section: s.section || 'A', admissionType: s.admissionType || 'regular', programId: s.programId?._id || s.programId || '', departmentId: s.departmentId?._id || s.departmentId || '' });
    setEditTarget(s);
    setShowModal(true);
  };

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const save = async () => {
    if (!form.name || !form.registerNumber || !form.programId || !form.departmentId) {
      toast.warn('Name, register number, program, and department are required.');
      return;
    }
    setSaving(true);
    try {
      const prog = programs.find(p => p._id === form.programId);
      const dept = departments.find(d => d._id === form.departmentId);
      const payload = { ...form, program: form.program || prog?.name || '', department: form.department || dept?.name || '', batchYear: parseInt(form.batchYear), currentSemester: parseInt(form.currentSemester) };
      if (editTarget) {
        await studentService.update(editTarget._id, payload);
        toast.success('Student updated.');
      } else {
        await studentService.create(payload);
        toast.success('Student created.');
      }
      setShowModal(false);
      loadStudents();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed.'); }
    finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await studentService.delete(deleteTarget._id);
      toast.success('Student deleted.');
      setShowDeleteModal(false);
      setDeleteTarget(null);
      loadStudents();
    } catch { toast.error('Delete failed.'); }
    finally { setDeleting(false); }
  };

  const filtered = students.filter(s =>
    !filters.search || s.name.toLowerCase().includes(filters.search.toLowerCase()) || s.registerNumber.toLowerCase().includes(filters.search.toLowerCase())
  );

  const CGPA_COLOR = cgpa => cgpa >= 8 ? '#10B981' : cgpa >= 6 ? '#F59E0B' : '#EF4444';

  return (
    <>
      <ToastContainer />
      <PageHeader
        title="Students"
        subtitle={`${pagination.total} students across all programs`}
        actions={<button className="btn-primary-custom" onClick={openCreate}><i className="bi bi-plus-lg" />Add Student</button>}
      />

      {/* Filters */}
      <div className="card p-3 mb-3" style={{ borderRadius: 10 }}>
        <div className="row g-2">
          <div className="col-md-4">
            <input className="form-input-clean" placeholder="Search name or register number…" value={filters.search} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))} />
          </div>
          <div className="col-md-2">
            <select className="form-input-clean" value={filters.programId} onChange={e => setFilters(f => ({ ...f, programId: e.target.value }))}>
              <option value="">All Programs</option>
              {programs.map(p => <option key={p._id} value={p._id}>{p.degree} {p.name}</option>)}
            </select>
          </div>
          <div className="col-md-2">
            <select className="form-input-clean" value={filters.semester} onChange={e => setFilters(f => ({ ...f, semester: e.target.value }))}>
              <option value="">All Semesters</option>
              {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
            </select>
          </div>
          <div className="col-md-2">
            <select className="form-input-clean" value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
              <option value="">All Statuses</option>
              {STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="col-md-2">
            <button className="btn-ghost-custom w-100 justify-content-center" onClick={() => setFilters({ programId: '', semester: '', section: '', status: 'active', search: '' })}>
              <i className="bi bi-x-circle" />Clear
            </button>
          </div>
        </div>
      </div>

      {loading && <LoadingSpinner fullPage />}

      {!loading && (
        <div className="row g-3">
          {/* Table */}
          <div className={selectedStudent ? 'col-lg-8' : 'col-12'}>
            <div className="card" style={{ borderRadius: 10 }}>
              {filtered.length === 0
                ? <EmptyState icon="bi-people" title="No students found" subtitle="Add students or adjust filters." action={<button className="btn-primary-custom btn-sm-custom" onClick={openCreate}><i className="bi bi-plus-lg" />Add Student</button>} />
                : (
                  <div style={{ overflowX: 'auto' }}>
                    <table className="table-clean">
                      <thead><tr><th>Student</th><th>Register No.</th><th>Program</th><th>Sem</th><th>CGPA</th><th>Status</th><th /></tr></thead>
                      <tbody>
                        {filtered.map(s => (
                          <tr key={s._id} style={{ cursor: 'pointer' }} onClick={() => setSelectedStudent(s)}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                                <div style={{ width: 30, height: 30, borderRadius: '50%', background: '#E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, color: '#374151', flexShrink: 0 }}>
                                  {s.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 500, fontSize: 13 }}>{s.name}</div>
                                  <div style={{ fontSize: 11, color: '#9CA3AF' }}>{s.section && `Sec ${s.section}`}</div>
                                </div>
                              </div>
                            </td>
                            <td style={{ fontSize: 12.5, fontFamily: 'monospace' }}>{s.registerNumber}</td>
                            <td><div style={{ fontSize: 12 }}>{s.degree}</div><div style={{ fontSize: 11, color: '#9CA3AF' }}>{s.batchYear}</div></td>
                            <td style={{ fontSize: 13 }}>Sem {s.currentSemester}</td>
                            <td><span style={{ fontWeight: 600, color: CGPA_COLOR(s.cgpa || 0) }}>{s.cgpa?.toFixed(2) || '—'}</span></td>
                            <td><span className={`badge-soft ${s.status === 'active' ? 'badge-success' : s.status === 'graduated' ? 'badge-teal' : 'badge-gray'}`}>{s.status}</span></td>
                            <td>
                              <div className="d-flex gap-1" onClick={e => e.stopPropagation()}>
                                <button className="btn-icon" onClick={() => openEdit(s)} title="Edit"><i className="bi bi-pencil" style={{ fontSize: 13 }} /></button>
                                <button className="btn-icon" onClick={() => { setDeleteTarget(s); setShowDeleteModal(true); }} title="Delete"><i className="bi bi-trash" style={{ fontSize: 13, color: '#EF4444' }} /></button>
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

          {/* Student detail */}
          {selectedStudent && (
            <div className="col-lg-4">
              <div className="card p-3" style={{ borderRadius: 10 }}>
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div style={{ fontSize: 14, fontWeight: 600 }}>Student Profile</div>
                  <button className="btn-icon" onClick={() => setSelectedStudent(null)}><i className="bi bi-x" /></button>
                </div>
                <div style={{ textAlign: 'center', marginBottom: 14 }}>
                  <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#374151', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 700, color: '#fff', margin: '0 auto 8px' }}>
                    {selectedStudent.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{selectedStudent.name}</div>
                  <div style={{ fontSize: 12, color: '#6B7280' }}>{selectedStudent.registerNumber}</div>
                </div>
                {[
                  { label: 'Program', value: selectedStudent.program },
                  { label: 'Degree', value: selectedStudent.degree },
                  { label: 'Semester', value: `Sem ${selectedStudent.currentSemester}` },
                  { label: 'Section', value: selectedStudent.section },
                  { label: 'Batch', value: selectedStudent.batchYear },
                  { label: 'CGPA', value: selectedStudent.cgpa?.toFixed(2) || '—' },
                  { label: 'Credits Earned', value: `${selectedStudent.totalCreditsEarned || 0} / ${selectedStudent.totalCreditsRequired || 0}` },
                  { label: 'Active Backlogs', value: selectedStudent.activeBacklogs || 0 },
                  { label: 'Status', value: selectedStudent.status },
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #F9FAFB', fontSize: 12.5 }}>
                    <span style={{ color: '#6B7280' }}>{item.label}</span>
                    <span style={{ fontWeight: 500 }}>{item.value || '—'}</span>
                  </div>
                ))}
                <div className="d-flex gap-2 mt-3">
                  <button className="btn-ghost-custom btn-sm-custom flex-fill justify-content-center" onClick={() => openEdit(selectedStudent)}><i className="bi bi-pencil" />Edit</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 1050, overflowY: 'auto', padding: '20px 0', display: 'flex', alignItems: 'flex-start', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: '100%', maxWidth: 580, margin: '0 16px' }}>
            <div className="d-flex align-items-center justify-content-between mb-4">
              <div style={{ fontSize: 15, fontWeight: 600 }}>{editTarget ? 'Edit Student' : 'Add Student'}</div>
              <button className="btn-icon" onClick={() => setShowModal(false)}><i className="bi bi-x-lg" /></button>
            </div>
            <div className="row g-3">
              <div className="col-md-6"><label className="form-label-clean">Full Name *</label><input name="name" className="form-input-clean" value={form.name} onChange={handle} placeholder="Student full name" /></div>
              <div className="col-md-6"><label className="form-label-clean">Register Number *</label><input name="registerNumber" className="form-input-clean" value={form.registerNumber} onChange={handle} placeholder="REG001" /></div>
              <div className="col-md-6"><label className="form-label-clean">Email</label><input name="email" type="email" className="form-input-clean" value={form.email} onChange={handle} placeholder="student@edu.in" /></div>
              <div className="col-md-6"><label className="form-label-clean">Phone</label><input name="phone" className="form-input-clean" value={form.phone} onChange={handle} /></div>
              <div className="col-md-6"><label className="form-label-clean">Program *</label>
                <select name="programId" className="form-input-clean" value={form.programId} onChange={e => { handle(e); const p = programs.find(x => x._id === e.target.value); if (p) setForm(f => ({ ...f, programId: e.target.value, program: p.name, degree: p.degree })); }}>
                  <option value="">Select program…</option>
                  {programs.map(p => <option key={p._id} value={p._id}>{p.degree} {p.name}</option>)}
                </select>
              </div>
              <div className="col-md-6"><label className="form-label-clean">Department *</label>
                <select name="departmentId" className="form-input-clean" value={form.departmentId} onChange={e => { handle(e); const d = departments.find(x => x._id === e.target.value); if (d) setForm(f => ({ ...f, departmentId: e.target.value, department: d.name })); }}>
                  <option value="">Select department…</option>
                  {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                </select>
              </div>
              <div className="col-md-4"><label className="form-label-clean">Batch Year</label><input name="batchYear" type="number" className="form-input-clean" value={form.batchYear} onChange={handle} min={2000} max={2100} /></div>
              <div className="col-md-4"><label className="form-label-clean">Current Sem</label>
                <select name="currentSemester" className="form-input-clean" value={form.currentSemester} onChange={handle}>
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="col-md-4"><label className="form-label-clean">Section</label><input name="section" className="form-input-clean" value={form.section} onChange={handle} placeholder="A" /></div>
              <div className="col-md-6"><label className="form-label-clean">Gender</label>
                <select name="gender" className="form-input-clean" value={form.gender} onChange={handle}>
                  {GENDERS.map(g => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div className="col-md-6"><label className="form-label-clean">Date of Birth</label><input name="dateOfBirth" type="date" className="form-input-clean" value={form.dateOfBirth} onChange={handle} /></div>
            </div>
            <div className="d-flex justify-content-end gap-2 mt-4">
              <button className="btn-ghost-custom" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary-custom" onClick={save} disabled={saving}>
                {saving ? <><div className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} />Saving…</> : (editTarget ? 'Update Student' : 'Add Student')}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        show={showDeleteModal}
        title="Delete Student"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        onConfirm={confirmDelete}
        onCancel={() => { setShowDeleteModal(false); setDeleteTarget(null); }}
        confirmText="Delete"
        loading={deleting}
      />
    </>
  );
};

export default StudentManagementPage;
