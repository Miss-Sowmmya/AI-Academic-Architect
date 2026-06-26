import React, { useState, useEffect } from 'react';
import { analyticsService, programService } from '../services';
import { useTheme } from '../context/ThemeContext';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatCard from '../components/common/StatCard';
import BarChart from '../components/charts/BarChart';
import DoughnutChart from '../components/charts/DoughnutChart';
import LineChart from '../components/charts/LineChart';
import ToastContainer, { toast } from '../components/common/Toast';

const AnalyticsPage = () => {
  const { activeProgram, selectProgram } = useTheme();
  const [programs, setPrograms] = useState([]);
  const [selectedId, setSelectedId] = useState(activeProgram?._id || '');
  const [overview, setOverview] = useState(null);
  const [programData, setProgramData] = useState(null);
  const [studentData, setStudentData] = useState(null);
  const [facultyData, setFacultyData] = useState(null);
  const [resourceData, setResourceData] = useState(null);
  const [trend, setTrend] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const load = async () => {
      try {
        const [ovRes, pgRes] = await Promise.all([analyticsService.overview(), programService.getAll({ limit: 50 })]);
        setOverview(ovRes.data.data.overview);
        const progs = pgRes.data.data.programs || [];
        setPrograms(progs);
        if (!selectedId && progs.length > 0) setSelectedId(progs[0]._id);

        const [stRes, facRes, resRes, trendRes] = await Promise.all([
          analyticsService.students({}),
          analyticsService.faculty({}),
          analyticsService.resources({}),
          analyticsService.curriculumTrend({}),
        ]);
        setStudentData(stRes.data.data.metrics);
        setFacultyData(facRes.data.data.metrics);
        setResourceData(resRes.data.data.metrics);
        setTrend(trendRes.data.data.trend || []);
      } catch { toast.error('Failed to load analytics.'); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    analyticsService.program(selectedId).then(r => setProgramData(r.data.data)).catch(() => {});
    const prog = programs.find(p => p._id === selectedId);
    if (prog) selectProgram(prog);
  }, [selectedId, programs]);

  if (loading) return <LoadingSpinner fullPage text="Loading analytics…" />;

  const ov = overview || {};
  const sm = studentData || {};
  const fm = facultyData || {};
  const rm = resourceData || {};

  const TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'students', label: 'Students' },
    { id: 'faculty', label: 'Faculty' },
    { id: 'curriculum', label: 'Curriculum' },
    { id: 'resources', label: 'Resources' },
  ];

  // Chart data
  const cgpaBands = sm.cgpaBands || {};
  const cgpaLabels = ['Outstanding (9+)', 'Excellent (8-9)', 'Good (7-8)', 'Satisfactory (6-7)', 'Below Avg (5-6)', 'At Risk (<5)'];
  const cgpaValues = [cgpaBands.outstanding || 0, cgpaBands.excellent || 0, cgpaBands.good || 0, cgpaBands.satisfactory || 0, cgpaBands.belowAverage || 0, cgpaBands.atRisk || 0];

  const designations = (fm.distributions?.designation || []);
  const dLabels = designations.map(d => d.designation);
  const dValues = designations.map(d => d.count);

  const trendLabels = (trend || []).slice(-10).map(t => new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
  const trendDataset = [
    { label: 'Health Score', data: (trend || []).slice(-10).map(t => t.healthScore || 0), color: '#374151' },
    { label: 'Industry Alignment', data: (trend || []).slice(-10).map(t => t.industryAlignment || 0), color: '#6366F1' },
  ];

  const pdBySem = (programData?.subjects?.bySemester || []);
  const semLabels = pdBySem.map(s => `Sem ${s.semester}`);
  const semDataset = [
    { label: 'Subjects', data: pdBySem.map(s => s.count || 0), color: '#374151' },
    { label: 'Credits', data: pdBySem.map(s => s.credits || 0), color: '#6366F1' },
  ];

  return (
    <>
      <ToastContainer />
      <PageHeader
        title="Analytics"
        subtitle="Academic health metrics, student performance, and resource utilization"
        actions={
          <select className="form-input-clean" style={{ width: 260 }} value={selectedId}
            onChange={e => setSelectedId(e.target.value)}>
            <option value="">All programs</option>
            {programs.map(p => <option key={p._id} value={p._id}>{p.degree} {p.name}</option>)}
          </select>
        }
      />

      {/* Platform KPIs */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3"><StatCard label="Programs" value={ov.programs?.total || 0} delta={`${ov.programs?.active || 0} active`} icon="bi-journals" /></div>
        <div className="col-6 col-md-3"><StatCard label="Students" value={ov.students?.total || 0} delta={`${ov.students?.active || 0} active`} icon="bi-people" /></div>
        <div className="col-6 col-md-3"><StatCard label="Faculty" value={ov.faculty || 0} icon="bi-person-badge" delta="Across departments" /></div>
        <div className="col-6 col-md-3"><StatCard label="Avg Health Score" value={ov.avgCurriculumHealth || 0} suffix="/100" icon="bi-heart-pulse" color="#10B981" delta="Curriculum quality" /></div>
      </div>

      {/* Tabs */}
      <div className="card" style={{ borderRadius: 10 }}>
        <div style={{ borderBottom: '1px solid #E5E7EB', padding: '0 20px', display: 'flex', gap: 0, overflowX: 'auto' }}>
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              style={{ padding: '12px 16px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, fontWeight: activeTab === tab.id ? 500 : 400, color: activeTab === tab.id ? '#111827' : '#6B7280', borderBottom: activeTab === tab.id ? '2px solid #374151' : '2px solid transparent', marginBottom: -1, whiteSpace: 'nowrap' }}>
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-3">
          {/* Overview */}
          {activeTab === 'overview' && (
            <div className="row g-3">
              <div className="col-lg-8">
                <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 14 }}>Curriculum Health Trend</div>
                {trendLabels.length > 0
                  ? <LineChart labels={trendLabels} datasets={trendDataset} height={260} fill />
                  : <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9CA3AF', fontSize: 13 }}>Generate curriculum reports to see the trend.</div>
                }
              </div>
              <div className="col-lg-4">
                <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 14 }}>Platform Summary</div>
                <div className="d-flex flex-column gap-3">
                  {[
                    { label: 'Curriculum Reports', value: ov.curriculumReports || 0 },
                    { label: 'Gap Analyses', value: ov.gapAnalyses || 0 },
                    { label: 'Timetables', value: ov.timetables || 0 },
                    { label: 'Classrooms', value: ov.resources?.classrooms || 0 },
                    { label: 'Laboratories', value: ov.resources?.laboratories || 0 },
                    { label: 'Avg Industry Alignment', value: `${ov.avgIndustryAlignment || 0}%` },
                  ].map(item => (
                    <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #F9FAFB' }}>
                      <span style={{ fontSize: 13, color: '#6B7280' }}>{item.label}</span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Students */}
          {activeTab === 'students' && (
            <div className="row g-3">
              <div className="col-md-3 col-6"><StatCard label="Total Students" value={sm.totals?.total || 0} icon="bi-people" /></div>
              <div className="col-md-3 col-6"><StatCard label="Active" value={sm.totals?.active || 0} icon="bi-person-check" color="#10B981" /></div>
              <div className="col-md-3 col-6"><StatCard label="Avg CGPA" value={sm.performance?.avgCGPA || 0} icon="bi-trophy" color="#6366F1" /></div>
              <div className="col-md-3 col-6"><StatCard label="At Risk" value={sm.performance?.atRiskCount || 0} icon="bi-exclamation-triangle" color="#EF4444" deltaType="err" /></div>
              <div className="col-lg-6">
                <div style={{ fontWeight: 600, fontSize: 13, color: '#111827', marginBottom: 12 }}>CGPA Distribution</div>
                <DoughnutChart labels={cgpaLabels} values={cgpaValues} height={260} />
              </div>
              <div className="col-lg-6">
                <div style={{ fontWeight: 600, fontSize: 13, color: '#111827', marginBottom: 12 }}>Semester Distribution</div>
                <BarChart
                  labels={(sm.distributions?.semester || []).map(s => `Sem ${s.semester}`)}
                  datasets={[{ label: 'Students', data: (sm.distributions?.semester || []).map(s => s.count), color: '#374151' }]}
                  height={260}
                />
              </div>
            </div>
          )}

          {/* Faculty */}
          {activeTab === 'faculty' && (
            <div className="row g-3">
              <div className="col-md-3 col-6"><StatCard label="Total Faculty" value={fm.totals?.total || 0} icon="bi-person-badge" /></div>
              <div className="col-md-3 col-6"><StatCard label="Overloaded" value={fm.totals?.overloaded || 0} icon="bi-exclamation-triangle" color="#EF4444" deltaType="err" /></div>
              <div className="col-md-3 col-6"><StatCard label="Avg Utilization" value={fm.capacity?.avgUtilization || 0} suffix="%" icon="bi-speedometer2" color="#6366F1" /></div>
              <div className="col-md-3 col-6"><StatCard label="Workload Score" value={fm.capacity?.workloadScore || 0} suffix="/100" icon="bi-bar-chart" color="#10B981" /></div>
              <div className="col-lg-6">
                <div style={{ fontWeight: 600, fontSize: 13, color: '#111827', marginBottom: 12 }}>Designation Distribution</div>
                <DoughnutChart labels={dLabels} values={dValues} height={260} />
              </div>
              <div className="col-lg-6">
                <div style={{ fontWeight: 600, fontSize: 13, color: '#111827', marginBottom: 12 }}>Workload Issues</div>
                <div className="d-flex flex-column gap-2">
                  {(fm.overloadedList || []).length === 0
                    ? <div className="alert-success-custom"><i className="bi bi-check-circle" />No overloaded faculty members.</div>
                    : (fm.overloadedList || []).map((f, i) => (
                      <div key={i} style={{ padding: '10px 12px', background: '#FEF2F2', borderRadius: 8, border: '1px solid #FECACA' }}>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{f.name}</div>
                        <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>{f.currentHours}/{f.maxHours} hrs/week · {f.designation}</div>
                        <div className="progress-thin mt-2"><div className="fill" style={{ width: `${Math.min(100, (f.currentHours / f.maxHours) * 100)}%`, background: '#EF4444' }} /></div>
                      </div>
                    ))
                  }
                </div>
              </div>
            </div>
          )}

          {/* Curriculum */}
          {activeTab === 'curriculum' && (
            selectedId && programData ? (
              <div className="row g-3">
                <div className="col-md-3 col-6"><StatCard label="Total Subjects" value={programData.subjects?.total || 0} icon="bi-book" /></div>
                <div className="col-md-3 col-6"><StatCard label="Total Credits" value={programData.subjects?.totalCredits || 0} icon="bi-award" /></div>
                <div className="col-md-3 col-6"><StatCard label="Health Score" value={programData.curriculumHealth?.score || 0} suffix="/100" icon="bi-heart-pulse" color="#10B981" /></div>
                <div className="col-md-3 col-6"><StatCard label="Industry Alignment" value={programData.curriculumHealth?.industryAlignment || 0} suffix="%" icon="bi-briefcase" color="#6366F1" /></div>
                <div className="col-lg-8">
                  <div style={{ fontWeight: 600, fontSize: 13, color: '#111827', marginBottom: 12 }}>Subjects & Credits by Semester</div>
                  <BarChart labels={semLabels} datasets={semDataset} height={240} />
                </div>
                <div className="col-lg-4">
                  <div style={{ fontWeight: 600, fontSize: 13, color: '#111827', marginBottom: 12 }}>Subject Type Mix</div>
                  <DoughnutChart
                    labels={Object.keys(programData.subjects?.byType || {})}
                    values={Object.values(programData.subjects?.byType || {})}
                    height={240}
                  />
                </div>
                <div className="col-12">
                  <div style={{ fontWeight: 600, fontSize: 13, color: '#111827', marginBottom: 12 }}>Domain Coverage</div>
                  <table className="table-clean">
                    <thead><tr><th>Domain</th><th>Subjects</th><th>Credits</th><th>Coverage</th></tr></thead>
                    <tbody>
                      {(programData.subjects?.byDomain || []).sort((a, b) => b.credits - a.credits).map((d, i) => (
                        <tr key={i}>
                          <td style={{ fontWeight: 500 }}>{d.domain}</td>
                          <td>{d.count}</td>
                          <td>{d.credits}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div className="progress-thin" style={{ width: 80 }}>
                                <div className="fill" style={{ width: `${d.percent || 0}%`, background: '#374151' }} />
                              </div>
                              <span style={{ fontSize: 11.5 }}>{d.percent || 0}%</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px', color: '#9CA3AF' }}>Select a program to view curriculum analytics.</div>
            )
          )}

          {/* Resources */}
          {activeTab === 'resources' && (
            <div className="row g-3">
              <div className="col-md-3 col-6"><StatCard label="Classrooms" value={rm.classrooms?.total || 0} icon="bi-building" delta={`${rm.classrooms?.operational || 0} operational`} /></div>
              <div className="col-md-3 col-6"><StatCard label="Laboratories" value={rm.laboratories?.total || 0} icon="bi-flask" delta={`${rm.laboratories?.operational || 0} operational`} /></div>
              <div className="col-md-3 col-6"><StatCard label="Classroom Utilization" value={rm.classrooms?.avgUtilization || 0} suffix="%" icon="bi-speedometer2" color="#6366F1" /></div>
              <div className="col-md-3 col-6"><StatCard label="Lab Utilization" value={rm.laboratories?.avgUtilization || 0} suffix="%" icon="bi-speedometer2" color="#14B8A6" /></div>
              <div className="col-lg-6">
                <div style={{ fontWeight: 600, fontSize: 13, color: '#111827', marginBottom: 12 }}>Classroom Types</div>
                <DoughnutChart
                  labels={Object.keys(rm.classrooms?.byType || {})}
                  values={Object.values(rm.classrooms?.byType || {})}
                  height={230}
                />
              </div>
              <div className="col-lg-6">
                <div style={{ fontWeight: 600, fontSize: 13, color: '#111827', marginBottom: 12 }}>Laboratory Types</div>
                <DoughnutChart
                  labels={Object.keys(rm.laboratories?.byType || {})}
                  values={Object.values(rm.laboratories?.byType || {})}
                  height={230}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default AnalyticsPage;
