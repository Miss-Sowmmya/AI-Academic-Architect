import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { programService, profileService, aiService, departmentService } from '../services';
import { useTheme } from '../context/ThemeContext';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ToastContainer, { toast } from '../components/common/Toast';

const INDUSTRIES = ['Artificial Intelligence','Machine Learning','Cloud Computing','Data Science','Cybersecurity','DevOps / MLOps','Full Stack Development','Robotics','IoT','Blockchain','Generative AI','Computer Vision','NLP'];
const DEGREES = ['B.Tech','M.Tech','BCA','MCA','B.Sc','M.Sc','MBA','PhD','Diploma'];
const INST_TYPES = ['Autonomous University','Affiliated College','Deemed University','IIT','NIT','Other'];

const Step = ({ n, label, active, done }) => (
  <div className="d-flex align-items-center gap-2">
    <div style={{ width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11.5, fontWeight: 600, background: done ? '#10B981' : active ? '#374151' : '#E5E7EB', color: done || active ? '#fff' : '#9CA3AF', flexShrink: 0 }}>
      {done ? <i className="bi bi-check" style={{ fontSize: 12 }} /> : n}
    </div>
    <span style={{ fontSize: 12.5, fontWeight: active ? 500 : 400, color: active ? '#111827' : done ? '#6B7280' : '#9CA3AF' }}>{label}</span>
  </div>
);

const GraduateWizardPage = () => {
  const navigate = useNavigate();
  const { selectProgram } = useTheme();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [goalAnalysis, setGoalAnalysis] = useState(null);
  const [selectedIndustries, setSelectedIndustries] = useState([]);
  const [form, setForm] = useState({
    goal: '', name: '', degree: 'B.Tech', specialization: '', institution: '', institutionType: 'Autonomous University',
    durationYears: 4, durationSemesters: 8, creditsPerSemester: 24, departmentId: '', regulationYear: '2024',
    visionStatement: '',
  });

  useEffect(() => {
    departmentService.getAll({ limit: 50 }).then(r => setDepartments(r.data.data.departments || [])).catch(() => {});
  }, []);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const analyzeGoal = async () => {
    if (!form.goal.trim()) { toast.warn('Please enter a graduate goal.'); return; }
    setAnalyzing(true);
    try {
      const res = await aiService.analyzeGoal({ goal: form.goal });
      const data = res.data.data.analysis;
      setGoalAnalysis(data);
      setForm(f => ({ ...f, name: data.graduateTitle || f.name, specialization: data.graduateTitle || f.specialization, visionStatement: data.visionStatement || '' }));
      setSelectedIndustries(data.targetIndustries?.slice(0, 5) || []);
      toast.success('Goal analyzed! AI extracted ' + (data.requiredSkills?.length || 0) + ' required skills.');
      setStep(2);
    } catch {
      toast.error('AI analysis failed. Check your Gemini API key.');
    } finally {
      setAnalyzing(false);
    }
  };

  const toggleIndustry = (ind) => setSelectedIndustries(prev => prev.includes(ind) ? prev.filter(i => i !== ind) : [...prev, ind]);

  const launch = async () => {
    if (!form.name || !form.institution) { toast.warn('Program name and institution are required.'); return; }
    setLoading(true);
    try {
      // 1. Create program
      const pgRes = await programService.create({
        name: form.name, degree: form.degree, specialization: form.specialization,
        institution: form.institution, institutionType: form.institutionType,
        duration: { years: parseInt(form.durationYears), semesters: parseInt(form.durationSemesters) },
        creditsPerSemester: parseInt(form.creditsPerSemester),
        regulationYear: form.regulationYear, status: 'draft',
        description: form.visionStatement,
      });
      const program = pgRes.data.data.program;
      selectProgram(program);

      // 2. Run full AI pipeline
      await aiService.runPipeline({ goal: form.goal || form.visionStatement, programId: program._id });

      toast.success('AI pipeline complete! Curriculum generated.');
      navigate('/pipeline', { state: { programId: program._id, programName: program.name } });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to launch pipeline.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ToastContainer />
      <PageHeader title="Graduate Wizard" subtitle="Configure your target graduate profile. AI designs the complete academic journey." />

      {/* Step indicators */}
      <div className="card p-3 mb-4" style={{ borderRadius: 10 }}>
        <div className="d-flex align-items-center gap-4 flex-wrap">
          <Step n={1} label="Graduate Goal"      active={step === 1} done={step > 1} />
          <div style={{ flex: 1, height: 1, background: '#E5E7EB', minWidth: 20 }} />
          <Step n={2} label="Academic Profile"   active={step === 2} done={step > 2} />
          <div style={{ flex: 1, height: 1, background: '#E5E7EB', minWidth: 20 }} />
          <Step n={3} label="Industry Domains"   active={step === 3} done={step > 3} />
          <div style={{ flex: 1, height: 1, background: '#E5E7EB', minWidth: 20 }} />
          <Step n={4} label="Launch Pipeline"    active={step === 4} done={false} />
        </div>
      </div>

      <div style={{ maxWidth: 680, margin: '0 auto' }}>
        {/* Step 1 */}
        {step === 1 && (
          <div className="card p-4" style={{ borderRadius: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#111827', marginBottom: 4 }}>What graduate do you want to produce?</div>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 18 }}>Be specific about skills, industry, and career outcomes. AI uses this to build the entire curriculum.</div>
            <div className="mb-3">
              <textarea
                name="goal"
                className="form-input-clean"
                style={{ minHeight: 100, resize: 'vertical' }}
                placeholder={'e.g. "Create a B.Tech curriculum for AI Engineers capable of building production-grade ML systems with expertise in Deep Learning, MLOps, and Generative AI"'}
                value={form.goal}
                onChange={handle}
              />
            </div>
            <div className="d-flex flex-wrap gap-2 mb-4">
              {['AI Engineer','Full Stack Developer','Data Scientist','Cybersecurity Analyst','Cloud Architect'].map(p => (
                <button key={p} className="chip" onClick={() => setForm(f => ({ ...f, goal: `Create a curriculum for ${p}s with industry-ready skills and practical knowledge` }))}>
                  {p}
                </button>
              ))}
            </div>
            <div className="d-flex justify-content-end">
              <button className="btn-primary-custom" onClick={analyzeGoal} disabled={analyzing || !form.goal.trim()}>
                {analyzing ? <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />Analyzing with AI…</> : <><i className="bi bi-magic" />Analyze Goal</>}
              </button>
            </div>
            {goalAnalysis && (
              <div className="alert-success-custom mt-3">
                <i className="bi bi-check-circle-fill" style={{ flexShrink: 0 }} />
                <div><strong>AI Analysis Complete</strong> — Extracted {goalAnalysis.requiredSkills?.length || 0} required skills, {goalAnalysis.targetRoles?.length || 0} target roles, and {goalAnalysis.targetIndustries?.length || 0} industry domains.</div>
              </div>
            )}
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="card p-4" style={{ borderRadius: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#111827', marginBottom: 18 }}>Academic Profile</div>
            <div className="row g-3">
              <div className="col-12">
                <label className="form-label-clean">Program Name *</label>
                <input name="name" className="form-input-clean" placeholder="B.Tech Artificial Intelligence Engineering" value={form.name} onChange={handle} />
              </div>
              <div className="col-md-6">
                <label className="form-label-clean">Degree *</label>
                <select name="degree" className="form-input-clean" value={form.degree} onChange={handle}>
                  {DEGREES.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label-clean">Specialization</label>
                <input name="specialization" className="form-input-clean" placeholder="Artificial Intelligence" value={form.specialization} onChange={handle} />
              </div>
              <div className="col-12">
                <label className="form-label-clean">Institution *</label>
                <input name="institution" className="form-input-clean" placeholder="National Institute of Technology" value={form.institution} onChange={handle} />
              </div>
              <div className="col-md-6">
                <label className="form-label-clean">Institution Type</label>
                <select name="institutionType" className="form-input-clean" value={form.institutionType} onChange={handle}>
                  {INST_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label-clean">Regulation Year</label>
                <select name="regulationYear" className="form-input-clean" value={form.regulationYear} onChange={handle}>
                  {['2024','2023','2022','2021','2020'].map(y => <option key={y}>{y}</option>)}
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label-clean">Duration (Years)</label>
                <select name="durationYears" className="form-input-clean" value={form.durationYears} onChange={handle}>
                  {[2,3,4,5,6].map(n => <option key={n}>{n}</option>)}
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label-clean">Semesters</label>
                <select name="durationSemesters" className="form-input-clean" value={form.durationSemesters} onChange={handle}>
                  {[4,6,8,10,12].map(n => <option key={n}>{n}</option>)}
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label-clean">Credits / Semester</label>
                <input name="creditsPerSemester" type="number" className="form-input-clean" value={form.creditsPerSemester} onChange={handle} min={12} max={36} />
              </div>
              {departments.length > 0 && (
                <div className="col-12">
                  <label className="form-label-clean">Department (Optional)</label>
                  <select name="departmentId" className="form-input-clean" value={form.departmentId} onChange={handle}>
                    <option value="">Select department…</option>
                    {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                  </select>
                </div>
              )}
              <div className="col-12">
                <label className="form-label-clean">Vision Statement</label>
                <textarea name="visionStatement" className="form-input-clean" style={{ minHeight: 72, resize: 'vertical' }} placeholder="Describe the graduate outcome…" value={form.visionStatement} onChange={handle} />
              </div>
            </div>
            <div className="d-flex justify-content-between mt-4">
              <button className="btn-ghost-custom" onClick={() => setStep(1)}>← Back</button>
              <button className="btn-primary-custom" onClick={() => setStep(3)} disabled={!form.name || !form.institution}>
                Continue →
              </button>
            </div>
          </div>
        )}

        {/* Step 3 */}
        {step === 3 && (
          <div className="card p-4" style={{ borderRadius: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#111827', marginBottom: 4 }}>Target Industry Domains</div>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 18 }}>Select the industries this program targets. AI uses these to align curriculum with job market demands.</div>
            <div className="d-flex flex-wrap gap-2 mb-4">
              {INDUSTRIES.map(ind => (
                <span key={ind} className={`chip ${selectedIndustries.includes(ind) ? 'selected' : ''}`} onClick={() => toggleIndustry(ind)}>{ind}</span>
              ))}
            </div>
            {selectedIndustries.length > 0 && (
              <div className="alert-info-custom mb-3">
                <i className="bi bi-info-circle" style={{ flexShrink: 0 }} />
                <span>{selectedIndustries.length} domains selected: {selectedIndustries.join(', ')}</span>
              </div>
            )}
            {goalAnalysis && (
              <div className="card p-3 mb-3" style={{ background: '#FAFAF9', border: '1px solid #E5E7EB' }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: '#374151', marginBottom: 8 }}>AI-Detected Target Roles</div>
                <div className="d-flex flex-wrap gap-1">
                  {(goalAnalysis.targetRoles || []).map(r => (
                    <span key={r} className="badge-soft badge-indigo">{r}</span>
                  ))}
                </div>
              </div>
            )}
            <div className="d-flex justify-content-between">
              <button className="btn-ghost-custom" onClick={() => setStep(2)}>← Back</button>
              <button className="btn-primary-custom" onClick={() => setStep(4)}>Review & Launch →</button>
            </div>
          </div>
        )}

        {/* Step 4 */}
        {step === 4 && (
          <div className="card p-4" style={{ borderRadius: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#111827', marginBottom: 18 }}>Review & Launch AI Pipeline</div>
            <div className="row g-2 mb-4">
              {[
                { label: 'Program', value: `${form.degree} ${form.name}` },
                { label: 'Institution', value: form.institution },
                { label: 'Duration', value: `${form.durationYears} Years · ${form.durationSemesters} Semesters` },
                { label: 'Credits/Semester', value: form.creditsPerSemester },
                { label: 'Target Industries', value: selectedIndustries.join(', ') || 'Auto-detected' },
                { label: 'Regulation Year', value: form.regulationYear },
              ].map(item => (
                <div className="col-md-6" key={item.label}>
                  <div style={{ background: '#FAFAF9', borderRadius: 8, padding: '10px 14px', border: '1px solid #E5E7EB' }}>
                    <div style={{ fontSize: 10.5, color: '#9CA3AF', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 3 }}>{item.label}</div>
                    <div style={{ fontSize: 13, color: '#111827', fontWeight: 500 }}>{item.value || '—'}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="alert-info-custom mb-4">
              <i className="bi bi-cpu" style={{ flexShrink: 0 }} />
              <div>
                <strong>AI Pipeline will generate:</strong> Graduate profile → Curriculum subjects → Knowledge graph → Syllabus → Gap analysis → Curriculum report
              </div>
            </div>
            <div className="d-flex justify-content-between">
              <button className="btn-ghost-custom" onClick={() => setStep(3)}>← Back</button>
              <button className="btn-primary-custom" onClick={launch} disabled={loading}>
                {loading
                  ? <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />Launching Pipeline…</>
                  : <><i className="bi bi-cpu" />Launch AI Pipeline</>}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default GraduateWizardPage;
