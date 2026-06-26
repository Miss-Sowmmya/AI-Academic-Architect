import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { subjectService, programService, reportService } from '../services';
import { useTheme } from '../context/ThemeContext';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import StatCard from '../components/common/StatCard';
import BarChart from '../components/charts/BarChart';
import DoughnutChart from '../components/charts/DoughnutChart';
import ToastContainer, { toast } from '../components/common/Toast';

const TYPE_BADGE = { core: 'badge-gray', elective: 'badge-indigo', lab: 'badge-teal', project: 'badge-success', seminar: 'badge-warning', audit: 'badge-gray' };
const DOMAIN_COLORS = { 'AI/ML':'#6366F1','Data Science':'#14B8A6','Mathematics':'#F59E0B','Software Engineering':'#374151','Foundation':'#9CA3AF','Cloud/DevOps':'#3B82F6','Other':'#D1D5DB' };

const CurriculumDashboardPage = () => {
  const navigate = useNavigate();
  const { activeProgram, selectProgram } = useTheme();
  const [programs, setPrograms] = useState([]);
  const [selectedId, setSelectedId] = useState(activeProgram?._id || '');
  const [semesters, setSemesters] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeSem, setActiveSem] = useState('all');
  const [generating, setGenerating] = useState(false);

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
    Promise.all([
      subjectService.getBySemester(selectedId),
      reportService.getByProgram(selectedId).catch(() => ({ data: { data: { reports: [] } } })),
    ]).then(([semRes, repRes]) => {
      setSemesters(semRes.data.data.semesters || []);
      const reps = repRes.data.data.reports || [];
      setReport(reps[0] || null);
    }).catch(() => toast.error('Failed to load curriculum data.'))
    .finally(() => setLoading(false));
  }, [selectedId]);

  const handleProgramChange = (e) => {
    const id = e.target.value;
    setSelectedId(id);
    const prog = programs.find(p => p._id === id);
    if (prog) selectProgram(prog);
  };

  const generateReport = async () => {
    if (!selectedId) return;
    setGenerating(true);
    try {
      await reportService.generate({ programId: selectedId });
      toast.success('Curriculum report generated!');
      const repRes = await reportService.getByProgram(selectedId);
      setReport((repRes.data.data.reports || [])[0] || null);
    } catch { toast.error('Report generation failed.'); }
    finally { setGenerating(false); }
  };

  const allSubjects = semesters.flatMap(s => s.subjects || []);
  const displayed = activeSem === 'all' ? allSubjects : (semesters.find(s => s.semester === parseInt(activeSem))?.subjects || []);
  const totalCredits = allSubjects.reduce((sum, s) => sum + (s.credits || 0), 0);

  const barLabels = semesters.map(s => `Sem ${s.semester}`);
  const barDataset = [{ label: 'Subjects', data: semesters.map(s => s.count || 0), color: '#374151' }, { label: 'Credits', data: semesters.map(s => s.totalCredits || 0), color: '#6366F1' }];

  const domainCounts = allSubjects.reduce((acc, s) => { acc[s.domain] = (acc[s.domain] || 0) + 1; return acc; }, {});

  return (
    <>
      <ToastContainer />
      <PageHeader
        title="Curriculum Dashboard"
        subtitle="Subject structure, credit distribution, and curriculum health"
        actions={
          <div className="d-flex gap-2">
            <select className="form-input-clean" style={{ width: 260 }} value={selectedId} onChange={handleProgramChange}>
              <option value="">Select program…</option>
              {programs.map(p => <option key={p._id} value={p._id}>{p.degree} {p.name}</option>)}
            </select>
            <button className="btn-ghost-custom btn-sm-custom" onClick={generateReport} disabled={generating || !selectedId}>
              {generating ? <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : <i className="bi bi-file-earmark-bar-graph" />}
              Report
            </button>
            <button className="btn-primary-custom btn-sm-custom" onClick={() => navigate('/wizard')}>
              <i className="bi bi-plus-lg" />New
            </button>
          </div>
        }
      />

      {!selectedId && <EmptyState icon="bi-journals" title="Select a program" subtitle="Choose a program from the dropdown to view its curriculum." />}

      {selectedId && loading && <LoadingSpinner fullPage />}

      {selectedId && !loading && (
        <>
          {/* KPIs */}
          <div className="row g-3 mb-4">
            <div className="col-6 col-md-3"><StatCard label="Total Subjects" value={allSubjects.length} delta={`${semesters.length} semesters`} icon="bi-book" /></div>
            <div className="col-6 col-md-3"><StatCard label="Total Credits" value={totalCredits} delta="Program total" icon="bi-award" /></div>
            <div className="col-6 col-md-3"><StatCard label="Curriculum Health" value={report?.metrics?.curriculumHealthScore || 0} suffix="/100" icon="bi-heart-pulse" color="#10B981" /></div>
            <div className="col-6 col-md-3"><StatCard label="Industry Alignment" value={report?.metrics?.industryAlignmentScore || 0} suffix="%" icon="bi-briefcase" color="#6366F1" /></div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-lg-8">
              <div className="card p-3" style={{ borderRadius: 10 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 14 }}>Subjects & Credits by Semester</div>
                {semesters.length > 0 ? <BarChart labels={barLabels} datasets={barDataset} height={220} /> : <EmptyState icon="bi-bar-chart" title="No subject data" subtitle="Run the AI pipeline to generate subjects." />}
              </div>
            </div>
            <div className="col-lg-4">
              <div className="card p-3" style={{ borderRadius: 10 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 14 }}>Domain Distribution</div>
                {Object.keys(domainCounts).length > 0
                  ? <DoughnutChart labels={Object.keys(domainCounts)} values={Object.values(domainCounts)} height={200} />
                  : <EmptyState icon="bi-pie-chart" title="No domain data" />
                }
              </div>
            </div>
          </div>

          {/* Subject table */}
          <div className="card p-3" style={{ borderRadius: 10 }}>
            <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
              <div style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Subjects</div>
              <div className="d-flex gap-2 flex-wrap">
                <button className={`chip ${activeSem === 'all' ? 'selected' : ''}`} onClick={() => setActiveSem('all')}>All</button>
                {semesters.map(s => (
                  <button key={s.semester} className={`chip ${activeSem === s.semester ? 'selected' : ''}`} onClick={() => setActiveSem(s.semester)}>Sem {s.semester}</button>
                ))}
              </div>
            </div>
            {displayed.length === 0
              ? <EmptyState icon="bi-book" title="No subjects found" subtitle="Run the AI pipeline to generate subjects for this program." action={<button className="btn-primary-custom btn-sm-custom" onClick={() => navigate('/wizard')}><i className="bi bi-cpu" />Run AI Pipeline</button>} />
              : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="table-clean">
                    <thead><tr><th>Subject</th><th>Sem</th><th>Credits</th><th>Type</th><th>Domain</th><th>Industry Demand</th></tr></thead>
                    <tbody>
                      {displayed.map(s => (
                        <tr key={s._id}>
                          <td>
                            <div style={{ fontWeight: 500, fontSize: 13 }}>{s.name}</div>
                            {s.code && <div style={{ fontSize: 11, color: '#9CA3AF' }}>{s.code}</div>}
                          </td>
                          <td><span style={{ fontSize: 12 }}>Sem {s.semester}</span></td>
                          <td><span style={{ fontWeight: 500 }}>{s.credits}</span></td>
                          <td><span className={`badge-soft ${TYPE_BADGE[s.type] || 'badge-gray'}`}>{s.type}</span></td>
                          <td>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12 }}>
                              <span style={{ width: 8, height: 8, borderRadius: '50%', background: DOMAIN_COLORS[s.domain] || '#E5E7EB', flexShrink: 0 }} />
                              {s.domain}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div className="progress-thin" style={{ width: 70 }}>
                                <div className="fill" style={{ width: `${s.industryDemand || 0}%`, background: s.industryDemand >= 70 ? '#10B981' : '#F59E0B' }} />
                              </div>
                              <span style={{ fontSize: 11.5 }}>{s.industryDemand || 0}%</span>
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
        </>
      )}
    </>
  );
};

export default CurriculumDashboardPage;
