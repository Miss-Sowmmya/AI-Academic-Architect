import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { aiService, programService } from '../services';
import { useTheme } from '../context/ThemeContext';
import PageHeader from '../components/common/PageHeader';
import PipelineVisualizer from '../components/common/PipelineVisualizer';
import ToastContainer, { toast } from '../components/common/Toast';

const PipelinePage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { activeProgram, selectProgram } = useTheme();

  const [programs, setPrograms] = useState([]);
  const [selectedProgramId, setSelectedProgramId] = useState(location.state?.programId || activeProgram?._id || '');
  const [goal, setGoal] = useState('');
  const [running, setRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState([]);
  const [results, setResults] = useState(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    programService.getAll({ limit: 50 }).then(r => {
      const progs = r.data.data.programs || [];
      setPrograms(progs);
      if (!selectedProgramId && progs.length > 0) setSelectedProgramId(progs[0]._id);
    }).catch(() => {});
  }, []);

  const runPipeline = async () => {
    if (!selectedProgramId) { toast.warn('Please select a program.'); return; }
    if (!goal.trim()) { toast.warn('Please enter a graduate goal.'); return; }
    setRunning(true);
    setDone(false);
    setCompleted([]);
    setCurrentStep(1);
    setError('');
    setResults(null);

    // Simulate step-by-step progress while API runs
    const stepInterval = setInterval(() => {
      setCurrentStep(prev => {
        const next = prev + 1;
        setCompleted(c => [...c, prev]);
        if (next >= 8) clearInterval(stepInterval);
        return next;
      });
    }, 2200);

    try {
      const res = await aiService.runPipeline({ goal, programId: selectedProgramId });
      clearInterval(stepInterval);
      setCompleted([1,2,3,4,5,6,7,8,9,10]);
      setCurrentStep(11);
      setResults(res.data.data.summary);
      setDone(true);
      const prog = programs.find(p => p._id === selectedProgramId);
      if (prog) selectProgram(prog);
      toast.success('AI Pipeline completed successfully!');
    } catch (err) {
      clearInterval(stepInterval);
      setError(err.response?.data?.message || 'Pipeline failed. Check your Gemini API key and try again.');
      setRunning(false);
      setCurrentStep(0);
    } finally {
      setRunning(false);
    }
  };

  return (
    <>
      <ToastContainer />
      <PageHeader
        title="AI Processing Pipeline"
        subtitle="Full AI-powered curriculum generation — from graduate goal to academic blueprint"
      />

      <div className="row g-3">
        {/* Config panel */}
        <div className="col-lg-4">
          <div className="card p-4 mb-3" style={{ borderRadius: 10 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 16 }}>Pipeline Configuration</div>

            <div className="mb-3">
              <label className="form-label-clean">Select Program</label>
              <select className="form-input-clean" value={selectedProgramId} onChange={e => setSelectedProgramId(e.target.value)} disabled={running}>
                <option value="">Choose a program…</option>
                {programs.map(p => <option key={p._id} value={p._id}>{p.degree} {p.name}</option>)}
              </select>
            </div>

            <div className="mb-4">
              <label className="form-label-clean">Graduate Goal</label>
              <textarea
                className="form-input-clean"
                style={{ minHeight: 90, resize: 'vertical' }}
                placeholder='e.g. "Create a curriculum for AI Engineers with Deep Learning and MLOps expertise"'
                value={goal}
                onChange={e => setGoal(e.target.value)}
                disabled={running}
              />
              <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 4 }}>AI uses this to drive the entire generation process.</div>
            </div>

            <button className="btn-primary-custom w-100 justify-content-center" onClick={runPipeline} disabled={running || !selectedProgramId || !goal.trim()}>
              {running
                ? <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />Pipeline Running…</>
                : <><i className="bi bi-cpu" />Run Full Pipeline</>}
            </button>

            {error && <div className="alert-danger-custom mt-3"><i className="bi bi-x-circle" style={{ flexShrink: 0 }} />{error}</div>}
          </div>

          {/* Results summary */}
          {results && (
            <div className="card p-4" style={{ borderRadius: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 14 }}>
                <i className="bi bi-check-circle-fill text-success me-2" />Pipeline Results
              </div>
              <div className="d-flex flex-column gap-2">
                {[
                  { label: 'Graduate Title', value: results.graduateTitle },
                  { label: 'Subjects Generated', value: results.subjectsGenerated },
                  { label: 'Total Credits', value: results.totalCredits },
                  { label: 'Skill Gaps Found', value: results.skillGapsFound },
                  { label: 'Curriculum Health', value: (results.curriculumHealthScore || 0) + '/100' },
                  { label: 'Industry Alignment', value: (results.industryAlignment || 0) + '%' },
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #F9FAFB' }}>
                    <span style={{ fontSize: 12.5, color: '#6B7280' }}>{item.label}</span>
                    <span style={{ fontSize: 12.5, fontWeight: 500, color: '#111827' }}>{item.value || '—'}</span>
                  </div>
                ))}
              </div>
              <div className="d-flex flex-column gap-2 mt-4">
                <button className="btn-primary-custom btn-sm-custom justify-content-center" onClick={() => navigate('/curriculum')}>
                  <i className="bi bi-journals" />View Curriculum
                </button>
                <button className="btn-ghost-custom btn-sm-custom justify-content-center" onClick={() => navigate('/knowledge-graph')}>
                  <i className="bi bi-diagram-3" />View Knowledge Graph
                </button>
                <button className="btn-ghost-custom btn-sm-custom justify-content-center" onClick={() => navigate('/gap-analysis')}>
                  <i className="bi bi-radar" />View Gap Analysis
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Pipeline steps */}
        <div className="col-lg-8">
          <div className="card p-4" style={{ borderRadius: 10 }}>
            <div className="d-flex align-items-center justify-content-between mb-4">
              <div style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Processing Steps</div>
              {running && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#6366F1', fontWeight: 500 }}>
                  <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2, borderTopColor: '#6366F1' }} />
                  Step {currentStep} of 10 running…
                </div>
              )}
              {done && <span className="badge-soft badge-success"><i className="bi bi-check-circle" />Complete</span>}
            </div>

            {!running && !done && currentStep === 0 && (
              <div className="text-center py-5" style={{ color: '#9CA3AF' }}>
                <i className="bi bi-cpu d-block mb-3" style={{ fontSize: 40, color: '#E5E7EB' }} />
                <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 4 }}>Ready to launch</div>
                <div style={{ fontSize: 13 }}>Configure the pipeline on the left and click "Run Full Pipeline".</div>
              </div>
            )}

            {(running || done) && (
              <PipelineVisualizer currentStep={currentStep} completedSteps={completed} />
            )}

            {done && (
              <div className="alert-success-custom mt-4">
                <i className="bi bi-check-circle-fill" style={{ flexShrink: 0 }} />
                <div>
                  <strong>Pipeline complete!</strong> The AI has generated a full academic architecture including curriculum, knowledge graph, syllabus outlines, and gap analysis.
                </div>
              </div>
            )}
          </div>

          {/* AI Insights */}
          <div className="card p-4 mt-3" style={{ borderRadius: 10 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 14 }}>What the AI Generated</div>
            <div className="row g-2">
              {[
                { icon: 'bi-journals',    label: 'Curriculum',      desc: 'Semester-wise subject structure with credits and prerequisites', to: '/curriculum' },
                { icon: 'bi-diagram-3',   label: 'Knowledge Graph', desc: 'Interactive dependency map across 6 knowledge layers', to: '/knowledge-graph' },
                { icon: 'bi-notebook',    label: 'Syllabi',         desc: 'Unit-wise content for all subjects with assessment schemes', to: '/syllabus' },
                { icon: 'bi-radar',       label: 'Gap Analysis',    desc: 'Industry skill gaps and subject overlap detection', to: '/gap-analysis' },
                { icon: 'bi-calendar-week', label: 'Timetable',     desc: 'Optimized weekly schedule with conflict detection', to: '/timetable' },
                { icon: 'bi-file-earmark-text', label: 'Report',    desc: 'Comprehensive curriculum health and improvement report', to: '/analytics' },
              ].map(item => (
                <div className="col-md-6" key={item.label}>
                  <div
                    style={{ background: '#FAFAF9', borderRadius: 8, padding: '12px 14px', border: '1px solid #E5E7EB', cursor: done ? 'pointer' : 'default', opacity: done ? 1 : .45 }}
                    onClick={() => done && navigate(item.to)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <i className={`bi ${item.icon}`} style={{ color: '#374151', fontSize: 15 }} />
                      <span style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>{item.label}</span>
                      {done && <i className="bi bi-arrow-right ms-auto" style={{ fontSize: 12, color: '#9CA3AF' }} />}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#9CA3AF' }}>{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PipelinePage;
