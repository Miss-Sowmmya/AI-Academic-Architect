import React, { useState, useEffect } from 'react';
import { timetableService, programService, conflictService } from '../services';
import { useTheme } from '../context/ThemeContext';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import StatCard from '../components/common/StatCard';
import TimetableGrid from '../components/common/TimetableGrid';
import ToastContainer, { toast } from '../components/common/Toast';

const TimetablePage = () => {
  const { activeProgram, selectProgram } = useTheme();
  const [programs, setPrograms] = useState([]);
  const [selectedId, setSelectedId] = useState(activeProgram?._id || '');
  const [semester, setSemester] = useState(1);
  const [section, setSection] = useState('A');
  const [timetable, setTimetable] = useState(null);
  const [conflicts, setConflicts] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [validating, setValidating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [activeTab, setActiveTab] = useState('grid');

  useEffect(() => {
    programService.getAll({ limit: 50 }).then(r => {
      const progs = r.data.data.programs || [];
      setPrograms(progs);
      if (!selectedId && progs.length > 0) setSelectedId(progs[0]._id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    loadTimetable();
  }, [selectedId, semester, section]);

  const loadTimetable = async () => {
    setLoading(true);
    setTimetable(null);
    try {
      const res = await timetableService.getByProgram(selectedId, semester);
      const tts = res.data.data.timetables || [];
      const tt = tts.find(t => t.section === section) || tts[0] || null;
      setTimetable(tt);
    } catch {
      setTimetable(null);
    } finally {
      setLoading(false);
    }
  };

  const generate = async () => {
    if (!selectedId) return;
    setGenerating(true);
    try {
      const res = await timetableService.generate({ programId: selectedId, semester: parseInt(semester), section });
      setTimetable(res.data.data.timetable);
      toast.success(`Timetable generated! Optimization score: ${res.data.data.timetable.optimizationScore}/100`);
      setActiveTab('grid');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Generation failed. Ensure subjects exist for this semester.');
    } finally {
      setGenerating(false);
    }
  };

  const validate = async () => {
    if (!timetable) return;
    setValidating(true);
    try {
      const res = await conflictService.detect(timetable._id);
      setConflicts(res.data.data.report);
      setActiveTab('conflicts');
      toast.success(`Validation complete. ${res.data.data.report.summary.hardConflicts} hard conflicts found.`);
    } catch { toast.error('Validation failed.'); }
    finally { setValidating(false); }
  };

  const publish = async () => {
    if (!timetable) return;
    setPublishing(true);
    try {
      await timetableService.publish(timetable._id);
      setTimetable(prev => ({ ...prev, status: 'published' }));
      toast.success('Timetable published!');
    } catch { toast.error('Publish failed.'); }
    finally { setPublishing(false); }
  };

  const handleProgramChange = (e) => {
    const id = e.target.value;
    setSelectedId(id);
    const prog = programs.find(p => p._id === id);
    if (prog) selectProgram(prog);
  };

  const STATUS_COLORS = { draft: '#9CA3AF', optimized: '#6366F1', approved: '#10B981', published: '#14B8A6' };

  return (
    <>
      <ToastContainer />
      <PageHeader
        title="Timetable"
        subtitle="AI-optimized weekly schedules with conflict detection"
        actions={
          <div className="d-flex gap-2 flex-wrap">
            <select className="form-input-clean" style={{ width: 220 }} value={selectedId} onChange={handleProgramChange}>
              <option value="">Select program…</option>
              {programs.map(p => <option key={p._id} value={p._id}>{p.degree} {p.name}</option>)}
            </select>
            <select className="form-input-clean" style={{ width: 100 }} value={semester} onChange={e => setSemester(parseInt(e.target.value))}>
              {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
            </select>
            <select className="form-input-clean" style={{ width: 80 }} value={section} onChange={e => setSection(e.target.value)}>
              {['A','B','C','D'].map(s => <option key={s}>{s}</option>)}
            </select>
            <button className="btn-ghost-custom btn-sm-custom" onClick={validate} disabled={validating || !timetable}>
              {validating ? <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : <i className="bi bi-shield-check" />}
              Validate
            </button>
            {timetable && timetable.status !== 'published' && (
              <button className="btn-ghost-custom btn-sm-custom" onClick={publish} disabled={publishing}>
                <i className="bi bi-send" />Publish
              </button>
            )}
            <button className="btn-primary-custom btn-sm-custom" onClick={generate} disabled={generating || !selectedId}>
              {generating ? <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : <i className="bi bi-stars" />}
              {timetable ? 'Regenerate' : 'Generate'}
            </button>
          </div>
        }
      />

      {!selectedId && <EmptyState icon="bi-calendar-week" title="Select a program" subtitle="Choose a program to view or generate timetables." />}

      {selectedId && loading && <LoadingSpinner fullPage />}

      {selectedId && !loading && (
        <>
          {timetable ? (
            <>
              {/* KPIs */}
              <div className="row g-3 mb-4">
                <div className="col-6 col-md-3">
                  <StatCard label="Optimization Score" value={timetable.optimizationScore || 0} suffix="/100" icon="bi-speedometer2"
                    color={timetable.optimizationScore >= 80 ? '#10B981' : '#F59E0B'}
                    delta={timetable.optimizationScore >= 80 ? 'Excellent' : 'Good'} />
                </div>
                <div className="col-6 col-md-3">
                  <StatCard label="Status" value={timetable.status || 'draft'} icon="bi-circle-fill"
                    color={STATUS_COLORS[timetable.status] || '#9CA3AF'} delta={`Section ${section}`} />
                </div>
                <div className="col-6 col-md-3">
                  <StatCard label="Conflicts" value={timetable.conflicts?.filter(c => !c.resolved).length || 0} icon="bi-exclamation-triangle"
                    color={timetable.conflicts?.length === 0 ? '#10B981' : '#EF4444'}
                    deltaType={timetable.conflicts?.length === 0 ? 'success' : 'err'}
                    delta={timetable.conflicts?.length === 0 ? '✓ None detected' : 'Require resolution'} />
                </div>
                <div className="col-6 col-md-3">
                  <StatCard label="Semester" value={`Sem ${semester}`} icon="bi-calendar-week" delta={`${timetable.workingDays?.length || 5} working days`} />
                </div>
              </div>

              {/* AI Insights */}
              {timetable.aiInsights?.length > 0 && (
                <div className="card p-3 mb-3" style={{ borderRadius: 10 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', marginBottom: 10 }}>
                    <i className="bi bi-stars me-2" style={{ color: '#6366F1' }} />AI Insights
                  </div>
                  <div className="d-flex flex-column gap-2">
                    {timetable.aiInsights.map((ins, i) => (
                      <div key={i} className={`alert-${ins.priority === 'success' ? 'success' : ins.priority === 'warning' ? 'warn' : 'info'}-custom`}>
                        <i className={`bi ${ins.priority === 'success' ? 'bi-check-circle' : ins.priority === 'warning' ? 'bi-exclamation-triangle' : 'bi-info-circle'}`} style={{ flexShrink: 0 }} />
                        <span style={{ fontSize: 12.5 }}>{ins.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tabs */}
              <div className="card" style={{ borderRadius: 10 }}>
                <div style={{ borderBottom: '1px solid #E5E7EB', padding: '0 20px', display: 'flex', gap: 0 }}>
                  {[
                    { id: 'grid', label: 'Timetable Grid' },
                    { id: 'conflicts', label: `Conflicts ${timetable.conflicts?.length > 0 ? `(${timetable.conflicts.length})` : ''}` },
                  ].map(tab => (
                    <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                      style={{ padding: '12px 16px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, fontWeight: activeTab === tab.id ? 500 : 400, color: activeTab === tab.id ? '#111827' : '#6B7280', borderBottom: activeTab === tab.id ? '2px solid #374151' : '2px solid transparent', marginBottom: -1 }}>
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="p-3">
                  {activeTab === 'grid' && (
                    <TimetableGrid
                      schedule={timetable.schedule || []}
                      timeSlots={timetable.timeSlots || []}
                      workingDays={timetable.workingDays}
                    />
                  )}

                  {activeTab === 'conflicts' && (
                    conflicts ? (
                      <div>
                        <div className="row g-3 mb-3">
                          {[
                            { label: 'Hard Conflicts', value: conflicts.summary.hardConflicts, color: '#EF4444' },
                            { label: 'Soft Conflicts', value: conflicts.summary.softConflicts, color: '#F59E0B' },
                            { label: 'Warnings', value: conflicts.summary.warnings, color: '#6366F1' },
                            { label: 'Conflict Score', value: `${conflicts.summary.conflictScore}/100`, color: '#10B981' },
                          ].map(item => (
                            <div className="col-6 col-md-3" key={item.label}>
                              <div className="kpi-card">
                                <div className="kpi-label">{item.label}</div>
                                <div className="kpi-value" style={{ color: item.color, fontSize: 22 }}>{item.value}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                        {conflicts.allConflicts?.length === 0
                          ? <div className="alert-success-custom"><i className="bi bi-check-circle-fill" />No conflicts detected. Timetable is fully optimized.</div>
                          : conflicts.allConflicts.map((c, i) => (
                            <div key={i} style={{ padding: '12px 14px', marginBottom: 8, border: `1px solid ${c.severity === 'hard' ? '#FECACA' : '#FDE68A'}`, borderRadius: 8, background: c.severity === 'hard' ? '#FEF2F2' : '#FFFBEB' }}>
                              <div style={{ fontSize: 13, fontWeight: 500, color: '#111827', marginBottom: 4 }}>{c.message}</div>
                              {c.resolution && <div style={{ fontSize: 12, color: '#6B7280' }}><i className="bi bi-lightbulb me-1" />{c.resolution}</div>}
                            </div>
                          ))
                        }
                      </div>
                    ) : (
                      <EmptyState icon="bi-shield-check" title="No validation run yet" subtitle="Click 'Validate' to check for scheduling conflicts." action={<button className="btn-primary-custom btn-sm-custom" onClick={validate}><i className="bi bi-shield-check" />Validate Now</button>} />
                    )
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="card p-4" style={{ borderRadius: 10 }}>
              <EmptyState
                icon="bi-calendar-week"
                title="No timetable found"
                subtitle={`Generate an AI-optimized timetable for Semester ${semester}, Section ${section}.`}
                action={
                  <button className="btn-primary-custom btn-sm-custom" onClick={generate} disabled={generating}>
                    {generating ? <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : <i className="bi bi-stars" />}
                    Generate Timetable
                  </button>
                }
              />
            </div>
          )}
        </>
      )}
    </>
  );
};

export default TimetablePage;
