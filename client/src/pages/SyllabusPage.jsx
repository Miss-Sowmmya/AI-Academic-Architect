import React, { useState, useEffect } from 'react';
import { syllabusService, subjectService, programService } from '../services';
import { useTheme } from '../context/ThemeContext';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ToastContainer, { toast } from '../components/common/Toast';

const STATUS_BADGE = { draft: 'badge-gray', reviewed: 'badge-indigo', approved: 'badge-success', published: 'badge-teal' };

const SyllabusPage = () => {
  const { activeProgram, selectProgram } = useTheme();
  const [programs, setPrograms] = useState([]);
  const [selectedId, setSelectedId] = useState(activeProgram?._id || '');
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [syllabus, setSyllabus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [expandedUnit, setExpandedUnit] = useState(0);

  useEffect(() => {
    programService.getAll({ limit: 50 }).then(r => {
      const progs = r.data.data.programs || [];
      setPrograms(progs);
      if (!selectedId && progs.length > 0) setSelectedId(progs[0]._id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    subjectService.getAll({ programId: selectedId, limit: 100 }).then(r => {
      setSubjects(r.data.data.subjects || []);
      setSelectedSubject(null);
      setSyllabus(null);
    }).catch(() => {});
  }, [selectedId]);

  const loadSyllabus = async (subject) => {
    setSelectedSubject(subject);
    setSyllabus(null);
    setLoading(true);
    try {
      const res = await syllabusService.getBySubject(subject._id);
      setSyllabus(res.data.data.syllabus);
      setExpandedUnit(0);
    } catch {
      setSyllabus(null);
    } finally {
      setLoading(false);
    }
  };

  const generateSyllabus = async () => {
    if (!selectedSubject) return;
    setGenerating(true);
    try {
      const res = await syllabusService.generate({ subjectId: selectedSubject._id, programId: selectedId });
      setSyllabus(res.data.data.syllabus);
      setExpandedUnit(0);
      toast.success('Syllabus generated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Syllabus generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const updateStatus = async (status) => {
    if (!syllabus) return;
    try {
      const res = await syllabusService.updateStatus(syllabus._id, status);
      setSyllabus(res.data.data.syllabus);
      toast.success(`Status updated to ${status}.`);
    } catch { toast.error('Status update failed.'); }
  };

  const semGroups = subjects.reduce((acc, s) => {
    if (!acc[s.semester]) acc[s.semester] = [];
    acc[s.semester].push(s);
    return acc;
  }, {});

  return (
    <>
      <ToastContainer />
      <PageHeader
        title="Syllabus"
        subtitle="AI-generated unit-wise course content for all subjects"
        actions={
          <select className="form-input-clean" style={{ width: 280 }} value={selectedId}
            onChange={e => { setSelectedId(e.target.value); const p = programs.find(x => x._id === e.target.value); if (p) selectProgram(p); }}>
            <option value="">Select program…</option>
            {programs.map(p => <option key={p._id} value={p._id}>{p.degree} {p.name}</option>)}
          </select>
        }
      />

      {!selectedId && <EmptyState icon="bi-notebook" title="Select a program" subtitle="Choose a program to browse syllabi." />}

      {selectedId && (
        <div className="row g-3">
          {/* Subject list */}
          <div className="col-lg-3">
            <div className="card" style={{ borderRadius: 10 }}>
              <div style={{ padding: '14px 16px', borderBottom: '1px solid #E5E7EB', fontSize: 13, fontWeight: 600, color: '#111827' }}>
                Subjects ({subjects.length})
              </div>
              <div style={{ maxHeight: 520, overflowY: 'auto' }}>
                {subjects.length === 0
                  ? <div className="p-3"><EmptyState icon="bi-book" title="No subjects" subtitle="Run the AI pipeline first." /></div>
                  : Object.entries(semGroups).sort(([a], [b]) => a - b).map(([sem, subs]) => (
                    <div key={sem}>
                      <div style={{ padding: '8px 14px', background: '#F9FAFB', fontSize: 10.5, fontWeight: 500, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '.5px', borderBottom: '1px solid #F3F4F6' }}>
                        Semester {sem}
                      </div>
                      {subs.map(s => (
                        <div key={s._id}
                          onClick={() => loadSyllabus(s)}
                          style={{ padding: '10px 14px', cursor: 'pointer', borderBottom: '1px solid #F9FAFB', background: selectedSubject?._id === s._id ? '#F0F9FF' : '#fff', borderLeft: selectedSubject?._id === s._id ? '3px solid #374151' : '3px solid transparent', transition: 'all .15s' }}>
                          <div style={{ fontSize: 12.5, fontWeight: selectedSubject?._id === s._id ? 500 : 400, color: '#111827' }}>{s.name}</div>
                          <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{s.credits} credits · {s.type}</div>
                        </div>
                      ))}
                    </div>
                  ))
                }
              </div>
            </div>
          </div>

          {/* Syllabus viewer */}
          <div className="col-lg-9">
            {!selectedSubject && (
              <div className="card p-4" style={{ borderRadius: 10 }}>
                <EmptyState icon="bi-notebook" title="Select a subject" subtitle="Click a subject on the left to view or generate its syllabus." />
              </div>
            )}

            {selectedSubject && loading && <LoadingSpinner fullPage text="Loading syllabus…" />}

            {selectedSubject && !loading && (
              <div className="card p-4" style={{ borderRadius: 10 }}>
                {/* Header */}
                <div className="d-flex align-items-start justify-content-between mb-3 flex-wrap gap-2">
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 600, color: '#111827' }}>{selectedSubject.name}</div>
                    <div style={{ fontSize: 12.5, color: '#6B7280', marginTop: 3 }}>
                      {selectedSubject.code && <span className="me-2">{selectedSubject.code} ·</span>}
                      Semester {selectedSubject.semester} · {selectedSubject.credits} Credits · {selectedSubject.domain}
                    </div>
                  </div>
                  <div className="d-flex gap-2 align-items-center">
                    {syllabus && (
                      <>
                        <span className={`badge-soft ${STATUS_BADGE[syllabus.status] || 'badge-gray'}`}>{syllabus.status}</span>
                        <select className="form-input-clean" style={{ width: 130, fontSize: 12 }} value={syllabus.status} onChange={e => updateStatus(e.target.value)}>
                          {['draft', 'reviewed', 'approved', 'published'].map(s => <option key={s}>{s}</option>)}
                        </select>
                      </>
                    )}
                    <button className="btn-primary-custom btn-sm-custom" onClick={generateSyllabus} disabled={generating}>
                      {generating ? <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : <i className="bi bi-stars" />}
                      {syllabus ? 'Regenerate' : 'Generate AI Syllabus'}
                    </button>
                  </div>
                </div>

                {!syllabus && (
                  <EmptyState
                    icon="bi-notebook"
                    title="No syllabus found"
                    subtitle="Click 'Generate AI Syllabus' to create detailed unit-wise content."
                  />
                )}

                {syllabus && (
                  <>
                    {/* Course Objectives */}
                    {syllabus.courseObjectives?.length > 0 && (
                      <div className="mb-4">
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 8 }}>Course Objectives</div>
                        <ol style={{ paddingLeft: 18, margin: 0 }}>
                          {syllabus.courseObjectives.map((o, i) => <li key={i} style={{ fontSize: 13, color: '#374151', marginBottom: 4, lineHeight: 1.6 }}>{o}</li>)}
                        </ol>
                      </div>
                    )}

                    <div className="divider" />

                    {/* Units */}
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 12 }}>
                      Units ({syllabus.units?.length || 0})
                    </div>
                    {(syllabus.units || []).map((unit, ui) => (
                      <div key={ui} style={{ border: '1px solid #E5E7EB', borderRadius: 9, marginBottom: 8, overflow: 'hidden' }}>
                        <div
                          style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', background: expandedUnit === ui ? '#FAFAF9' : '#fff' }}
                          onClick={() => setExpandedUnit(expandedUnit === ui ? -1 : ui)}
                        >
                          <div style={{ width: 28, height: 28, borderRadius: 7, background: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, color: '#374151', flexShrink: 0 }}>
                            {unit.unitNumber}
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 13.5, fontWeight: 500, color: '#111827' }}>{unit.title}</div>
                            <div style={{ fontSize: 11.5, color: '#9CA3AF', marginTop: 2 }}>{unit.hours} hours · {unit.topics?.length || 0} topics</div>
                          </div>
                          <i className={`bi bi-chevron-${expandedUnit === ui ? 'up' : 'down'}`} style={{ fontSize: 12, color: '#9CA3AF' }} />
                        </div>
                        {expandedUnit === ui && (
                          <div style={{ padding: '0 16px 16px', borderTop: '1px solid #E5E7EB' }}>
                            {(unit.topics || []).map((topic, ti) => (
                              <div key={ti} style={{ marginTop: 10 }}>
                                <div style={{ fontSize: 12.5, fontWeight: 500, color: '#374151' }}>{topic.name}</div>
                                {topic.subtopics?.length > 0 && (
                                  <ul style={{ paddingLeft: 16, margin: '4px 0 0' }}>
                                    {topic.subtopics.map((st, si) => <li key={si} style={{ fontSize: 12, color: '#6B7280', marginBottom: 2 }}>{st}</li>)}
                                  </ul>
                                )}
                              </div>
                            ))}
                            {unit.learningOutcomes?.length > 0 && (
                              <div style={{ marginTop: 12, background: '#F0FDF4', borderRadius: 7, padding: '10px 12px' }}>
                                <div style={{ fontSize: 11, fontWeight: 600, color: '#065F46', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.5px' }}>Learning Outcomes</div>
                                {unit.learningOutcomes.map((lo, li) => <div key={li} style={{ fontSize: 12, color: '#374151', marginBottom: 3 }}>• {lo}</div>)}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}

                    {/* Books & Resources */}
                    {(syllabus.textBooks?.length > 0 || syllabus.referenceBooks?.length > 0) && (
                      <>
                        <div className="divider" />
                        <div className="row g-3">
                          {syllabus.textBooks?.length > 0 && (
                            <div className="col-md-6">
                              <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 8 }}>Text Books</div>
                              {syllabus.textBooks.map((b, i) => (
                                <div key={i} style={{ background: '#FAFAF9', borderRadius: 7, padding: '9px 12px', marginBottom: 6, border: '1px solid #E5E7EB' }}>
                                  <div style={{ fontSize: 12.5, fontWeight: 500, color: '#111827' }}>{b.title}</div>
                                  <div style={{ fontSize: 11.5, color: '#9CA3AF', marginTop: 2 }}>{b.author} · {b.publisher}{b.year ? ` · ${b.year}` : ''}</div>
                                </div>
                              ))}
                            </div>
                          )}
                          {syllabus.referenceBooks?.length > 0 && (
                            <div className="col-md-6">
                              <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 8 }}>Reference Books</div>
                              {syllabus.referenceBooks.map((b, i) => (
                                <div key={i} style={{ background: '#FAFAF9', borderRadius: 7, padding: '9px 12px', marginBottom: 6, border: '1px solid #E5E7EB' }}>
                                  <div style={{ fontSize: 12.5, fontWeight: 500, color: '#111827' }}>{b.title}</div>
                                  <div style={{ fontSize: 11.5, color: '#9CA3AF', marginTop: 2 }}>{b.author}{b.year ? ` · ${b.year}` : ''}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {/* Assessment */}
                    {syllabus.assessmentScheme && (
                      <>
                        <div className="divider" />
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 10 }}>Assessment Scheme</div>
                        <div className="row g-2">
                          <div className="col-md-6">
                            <div style={{ background: '#EDE9FE', borderRadius: 9, padding: '12px 16px', textAlign: 'center' }}>
                              <div style={{ fontSize: 24, fontWeight: 700, color: '#4C1D95' }}>{syllabus.assessmentScheme.internalMarks || 40}%</div>
                              <div style={{ fontSize: 12, color: '#6D28D9' }}>Internal Assessment</div>
                            </div>
                          </div>
                          <div className="col-md-6">
                            <div style={{ background: '#F0FDF4', borderRadius: 9, padding: '12px 16px', textAlign: 'center' }}>
                              <div style={{ fontSize: 24, fontWeight: 700, color: '#065F46' }}>{syllabus.assessmentScheme.externalMarks || 60}%</div>
                              <div style={{ fontSize: 12, color: '#047857' }}>End Semester Exam</div>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default SyllabusPage;
