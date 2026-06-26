import React, { useState, useEffect } from 'react';
import { gapService, programService } from '../services';
import { useTheme } from '../context/ThemeContext';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import StatCard from '../components/common/StatCard';
import BarChart from '../components/charts/BarChart';
import ToastContainer, { toast } from '../components/common/Toast';

const PRIORITY_BADGE = { critical: 'badge-danger', high: 'badge-warning', medium: 'badge-indigo', low: 'badge-gray' };
const SEVERITY_COLOR = { critical: '#EF4444', moderate: '#F59E0B', minor: '#10B981' };

const GapAnalysisPage = () => {
  const { activeProgram, selectProgram } = useTheme();
  const [programs, setPrograms] = useState([]);
  const [selectedId, setSelectedId] = useState(activeProgram?._id || '');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState('gaps');

  useEffect(() => {
    programService.getAll({ limit: 50 }).then(r => {
      const progs = r.data.data.programs || [];
      setPrograms(progs);
      if (!selectedId && progs.length > 0) setSelectedId(progs[0]._id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setLoading(true);
    gapService.getByProgram(selectedId)
      .then(r => setAnalysis(r.data.data.analysis))
      .catch(() => setAnalysis(null))
      .finally(() => setLoading(false));
  }, [selectedId]);

  const generate = async () => {
    if (!selectedId) return;
    setGenerating(true);
    try {
      const res = await gapService.generate({ programId: selectedId });
      setAnalysis(res.data.data.analysis);
      toast.success('Gap analysis complete!');
    } catch { toast.error('Gap analysis failed. Ensure the program has subjects.'); }
    finally { setGenerating(false); }
  };

  const handleProgramChange = (e) => {
    const id = e.target.value;
    setSelectedId(id);
    const prog = programs.find(p => p._id === id);
    if (prog) selectProgram(prog);
  };

  const scores = analysis?.scores || {};
  const gaps = analysis?.skillGaps || [];
  const overlaps = analysis?.subjectOverlaps || [];
  const recs = analysis?.recommendations || [];

  const criticalGaps = gaps.filter(g => g.priority === 'critical');
  const highGaps = gaps.filter(g => g.priority === 'high');

  const gapBarLabels = gaps.slice(0, 8).map(g => g.skillName?.slice(0, 14) + (g.skillName?.length > 14 ? '…' : ''));
  const gapBarData = [
    { label: 'Industry Demand %', data: gaps.slice(0, 8).map(g => g.industryDemandPercent || 0), color: '#374151' },
    { label: 'Coverage %', data: gaps.slice(0, 8).map(g => g.curriculumCoveragePercent || 0), color: '#10B981' },
  ];

  const TABS = [
    { id: 'gaps', label: 'Skill Gaps', count: gaps.length },
    { id: 'overlaps', label: 'Overlaps', count: overlaps.length },
    { id: 'recs', label: 'Recommendations', count: recs.length },
  ];

  return (
    <>
      <ToastContainer />
      <PageHeader
        title="Gap Analysis"
        subtitle="Skill gaps, subject overlaps, and industry alignment assessment"
        actions={
          <div className="d-flex gap-2">
            <select className="form-input-clean" style={{ width: 260 }} value={selectedId} onChange={handleProgramChange}>
              <option value="">Select program…</option>
              {programs.map(p => <option key={p._id} value={p._id}>{p.degree} {p.name}</option>)}
            </select>
            <button className="btn-primary-custom btn-sm-custom" onClick={generate} disabled={generating || !selectedId}>
              {generating ? <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : <i className="bi bi-radar" />}
              {analysis ? 'Re-analyze' : 'Analyze'}
            </button>
          </div>
        }
      />

      {loading && <LoadingSpinner fullPage />}
      {!loading && !selectedId && <EmptyState icon="bi-radar" title="Select a program" subtitle="Choose a program to view its gap analysis." />}
      {!loading && selectedId && !analysis && (
        <EmptyState
          icon="bi-radar"
          title="No gap analysis found"
          subtitle="Run the AI gap analysis to identify skill gaps and curriculum issues."
          action={<button className="btn-primary-custom btn-sm-custom" onClick={generate} disabled={generating}><i className="bi bi-radar" />Run Gap Analysis</button>}
        />
      )}

      {!loading && analysis && (
        <>
          {/* Score KPIs */}
          <div className="row g-3 mb-4">
            <div className="col-6 col-md-3"><StatCard label="Curriculum Health" value={scores.curriculumHealth || 0} suffix="/100" icon="bi-heart-pulse" color="#10B981" delta="Overall score" /></div>
            <div className="col-6 col-md-3"><StatCard label="Industry Alignment" value={scores.industryAlignment || 0} suffix="%" icon="bi-briefcase" color="#6366F1" delta="vs 2024 benchmarks" /></div>
            <div className="col-6 col-md-3"><StatCard label="Critical Gaps" value={criticalGaps.length} icon="bi-exclamation-triangle" color="#EF4444" deltaType="err" delta="Require immediate action" /></div>
            <div className="col-6 col-md-3"><StatCard label="Subject Overlaps" value={overlaps.length} icon="bi-layers" color="#F59E0B" deltaType="warn" delta="Content duplication" /></div>
          </div>

          {/* Bar chart */}
          {gaps.length > 0 && (
            <div className="card p-3 mb-4" style={{ borderRadius: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 14 }}>Industry Demand vs Curriculum Coverage</div>
              <BarChart labels={gapBarLabels} datasets={gapBarData} height={220} />
            </div>
          )}

          {/* Tabs */}
          <div className="card" style={{ borderRadius: 10 }}>
            <div style={{ borderBottom: '1px solid #E5E7EB', padding: '0 20px', display: 'flex', gap: 0 }}>
              {TABS.map(tab => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  style={{ padding: '12px 16px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, fontWeight: activeTab === tab.id ? 500 : 400, color: activeTab === tab.id ? '#111827' : '#6B7280', borderBottom: activeTab === tab.id ? '2px solid #374151' : '2px solid transparent', marginBottom: -1 }}>
                  {tab.label} <span style={{ fontSize: 10.5, background: '#F3F4F6', color: '#6B7280', borderRadius: 20, padding: '1px 7px', marginLeft: 4 }}>{tab.count}</span>
                </button>
              ))}
            </div>

            <div className="p-3">
              {/* Skill Gaps */}
              {activeTab === 'gaps' && (
                gaps.length === 0
                  ? <EmptyState icon="bi-check-circle" title="No skill gaps detected" subtitle="Your curriculum covers all required skills." />
                  : <div>
                      {criticalGaps.length > 0 && (
                        <div className="alert-danger-custom mb-3">
                          <i className="bi bi-exclamation-triangle-fill" style={{ flexShrink: 0 }} />
                          <span>{criticalGaps.length} critical gaps require immediate action: {criticalGaps.map(g => g.skillName).join(', ')}</span>
                        </div>
                      )}
                      <table className="table-clean">
                        <thead><tr><th>Skill</th><th>Priority</th><th>Industry Demand</th><th>Coverage</th><th>Recommended Action</th></tr></thead>
                        <tbody>
                          {gaps.map((g, i) => (
                            <tr key={i}>
                              <td><div style={{ fontWeight: 500, fontSize: 13 }}>{g.skillName}</div><div style={{ fontSize: 11, color: '#9CA3AF' }}>{g.category}</div></td>
                              <td><span className={`badge-soft ${PRIORITY_BADGE[g.priority]}`}>{g.priority}</span></td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                                  <div className="progress-thin" style={{ width: 60 }}><div className="fill" style={{ width: `${g.industryDemandPercent || 0}%`, background: '#374151' }} /></div>
                                  <span style={{ fontSize: 11.5 }}>{g.industryDemandPercent || 0}%</span>
                                </div>
                              </td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                                  <div className="progress-thin" style={{ width: 60 }}><div className="fill" style={{ width: `${g.curriculumCoveragePercent || 0}%`, background: '#10B981' }} /></div>
                                  <span style={{ fontSize: 11.5 }}>{g.curriculumCoveragePercent || 0}%</span>
                                </div>
                              </td>
                              <td style={{ fontSize: 12, color: '#6B7280', maxWidth: 240 }}>{g.recommendedAction}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
              )}

              {/* Overlaps */}
              {activeTab === 'overlaps' && (
                overlaps.length === 0
                  ? <EmptyState icon="bi-layers" title="No significant overlaps" subtitle="Subject content is well differentiated." />
                  : <table className="table-clean">
                      <thead><tr><th>Subject 1</th><th>Subject 2</th><th>Overlap</th><th>Severity</th><th>Recommendation</th></tr></thead>
                      <tbody>
                        {overlaps.map((o, i) => (
                          <tr key={i}>
                            <td style={{ fontWeight: 500, fontSize: 13 }}>{o.subject1}</td>
                            <td style={{ fontWeight: 500, fontSize: 13 }}>{o.subject2}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                                <div className="progress-thin" style={{ width: 70 }}><div className="fill" style={{ width: `${o.overlapPercent || 0}%`, background: SEVERITY_COLOR[o.severity] || '#374151' }} /></div>
                                <span style={{ fontSize: 12, fontWeight: 500, color: SEVERITY_COLOR[o.severity] }}>{o.overlapPercent || 0}%</span>
                              </div>
                            </td>
                            <td><span className={`badge-soft ${o.severity === 'critical' ? 'badge-danger' : o.severity === 'moderate' ? 'badge-warning' : 'badge-success'}`}>{o.severity}</span></td>
                            <td style={{ fontSize: 12, color: '#6B7280', maxWidth: 240 }}>{o.recommendation}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
              )}

              {/* Recommendations */}
              {activeTab === 'recs' && (
                recs.length === 0
                  ? <EmptyState icon="bi-lightbulb" title="No recommendations" />
                  : <div className="d-flex flex-column gap-3">
                      {recs.map((r, i) => (
                        <div key={i} style={{ background: '#FAFAF9', borderRadius: 9, padding: '14px 16px', border: '1px solid #E5E7EB', borderLeft: `4px solid ${r.priority === 'critical' ? '#EF4444' : r.priority === 'high' ? '#F59E0B' : r.priority === 'medium' ? '#6366F1' : '#10B981'}` }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                            <span className={`badge-soft ${PRIORITY_BADGE[r.priority]}`}>{r.priority}</span>
                            <span style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>{r.action}</span>
                          </div>
                          {r.impact && <div style={{ fontSize: 12.5, color: '#6B7280' }}><strong>Impact:</strong> {r.impact}</div>}
                          {r.effort && <div style={{ fontSize: 11.5, color: '#9CA3AF', marginTop: 4 }}>Effort: {r.effort}</div>}
                        </div>
                      ))}
                    </div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default GapAnalysisPage;
