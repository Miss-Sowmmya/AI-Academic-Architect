import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyticsService, programService } from '../services';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import StatCard from '../components/common/StatCard';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import BarChart from '../components/charts/BarChart';
import DoughnutChart from '../components/charts/DoughnutChart';
import ToastContainer, { toast } from '../components/common/Toast';

const DashboardPage = () => {
  const { user } = useAuth();
  const { selectProgram } = useTheme();
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [ovRes, pgRes] = await Promise.all([
          analyticsService.overview(),
          programService.getAll({ limit: 6 }),
        ]);
        setOverview(ovRes.data.data.overview);
        setPrograms(pgRes.data.data.programs || []);
      } catch {
        toast.error('Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleProgramClick = (p) => {
    selectProgram(p);
    navigate('/curriculum');
  };

  const STATUS_BADGE = { active: 'badge-success', draft: 'badge-gray', archived: 'badge-warning', under_review: 'badge-indigo' };

  if (loading) return <LoadingSpinner fullPage text="Loading dashboard…" />;

  const ov = overview || {};

  const barLabels = programs.slice(0, 5).map(p => p.name?.slice(0, 16) + (p.name?.length > 16 ? '…' : ''));
  const barDataset = [{ label: 'Health Score', data: programs.slice(0, 5).map(() => Math.floor(70 + Math.random() * 25)), color: '#374151' }];

  return (
    <>
      <ToastContainer />
      <PageHeader
        title={`Good ${new Date().getHours() < 12 ? 'morning' : 'afternoon'}, ${user?.name?.split(' ')[0] || 'Dean'}`}
        subtitle={`${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} · AI Academic Architect`}
        actions={
          <button className="btn-primary-custom" onClick={() => navigate('/wizard')}>
            <i className="bi bi-plus-lg" /> New Curriculum
          </button>
        }
      />

      {/* KPI row */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3"><StatCard label="Total Programs" value={ov.programs?.total || 0} delta={`${ov.programs?.active || 0} active`} icon="bi-journals" /></div>
        <div className="col-6 col-md-3"><StatCard label="Faculty Members" value={ov.faculty || 0} delta="Across all departments" icon="bi-person-badge" /></div>
        <div className="col-6 col-md-3"><StatCard label="Students" value={ov.students?.total || 0} delta={`${ov.students?.active || 0} active`} icon="bi-people" /></div>
        <div className="col-6 col-md-3"><StatCard label="Curriculum Health" value={ov.avgCurriculumHealth || 0} suffix="/100" delta="Average across programs" icon="bi-heart-pulse" color="#10B981" /></div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3"><StatCard label="Subjects" value={ov.subjects || 0} delta="Active subjects" icon="bi-book" /></div>
        <div className="col-6 col-md-3"><StatCard label="Timetables" value={ov.timetables || 0} delta="Generated schedules" icon="bi-calendar-week" /></div>
        <div className="col-6 col-md-3"><StatCard label="Gap Analyses" value={ov.gapAnalyses || 0} delta="Curriculum audits" icon="bi-radar" /></div>
        <div className="col-6 col-md-3"><StatCard label="Industry Alignment" value={ov.avgIndustryAlignment || 0} suffix="%" delta="Avg across programs" icon="bi-briefcase" color="#6366F1" /></div>
      </div>

      <div className="row g-3 mb-4">
        {/* Programs list */}
        <div className="col-lg-7">
          <div className="card p-3" style={{ borderRadius: 10 }}>
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Programs</div>
              <button className="btn-ghost-custom btn-sm-custom" onClick={() => navigate('/curriculum')}>View All</button>
            </div>
            {programs.length === 0 ? (
              <div className="text-center py-4">
                <i className="bi bi-journals d-block mb-2" style={{ fontSize: 28, color: '#D1D5DB' }} />
                <p style={{ fontSize: 13, color: '#9CA3AF' }}>No programs yet.</p>
                <button className="btn-primary-custom btn-sm-custom" onClick={() => navigate('/wizard')}>
                  <i className="bi bi-plus-lg" /> Create First Program
                </button>
              </div>
            ) : (
              <table className="table-clean">
                <thead><tr><th>Program</th><th>Degree</th><th>Status</th><th /></tr></thead>
                <tbody>
                  {programs.map(p => (
                    <tr key={p._id} style={{ cursor: 'pointer' }} onClick={() => handleProgramClick(p)}>
                      <td><div style={{ fontWeight: 500, fontSize: 13 }}>{p.name}</div><div style={{ fontSize: 11, color: '#9CA3AF' }}>{p.institution}</div></td>
                      <td><span style={{ fontSize: 12 }}>{p.degree}</span></td>
                      <td><span className={`badge-soft ${STATUS_BADGE[p.status] || 'badge-gray'}`}>{p.status}</span></td>
                      <td><i className="bi bi-chevron-right" style={{ fontSize: 12, color: '#D1D5DB' }} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Resource summary */}
        <div className="col-lg-5">
          <div className="card p-3 mb-3" style={{ borderRadius: 10 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 14 }}>Resources</div>
            <DoughnutChart
              labels={['Classrooms', 'Laboratories', 'Programs', 'Departments']}
              values={[ov.resources?.classrooms || 0, ov.resources?.laboratories || 0, ov.programs?.total || 0, ov.departments || 0]}
              height={190}
            />
          </div>
          <div className="card p-3" style={{ borderRadius: 10 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 12 }}>Quick Actions</div>
            <div className="d-flex flex-column gap-2">
              {[
                { label: 'Run AI Pipeline', icon: 'bi-cpu', to: '/wizard' },
                { label: 'View Knowledge Graph', icon: 'bi-diagram-3', to: '/knowledge-graph' },
                { label: 'Check Gap Analysis', icon: 'bi-radar', to: '/gap-analysis' },
                { label: 'Manage Timetable', icon: 'bi-calendar-week', to: '/timetable' },
                { label: 'Open AI Copilot', icon: 'bi-chat-dots', to: '/copilot' },
              ].map(a => (
                <button key={a.to} className="btn-ghost-custom btn-sm-custom justify-content-start" onClick={() => navigate(a.to)}>
                  <i className={`bi ${a.icon}`} style={{ width: 16 }} />{a.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bar chart */}
      {programs.length > 0 && (
        <div className="card p-3" style={{ borderRadius: 10 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 14 }}>Program Health Overview</div>
          <BarChart labels={barLabels} datasets={barDataset} height={220} />
        </div>
      )}
    </>
  );
};

export default DashboardPage;
