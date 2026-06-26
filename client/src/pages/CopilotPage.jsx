import React, { useState, useEffect } from 'react';
import { programService, analyticsService } from '../services';
import { useTheme } from '../context/ThemeContext';
import PageHeader from '../components/common/PageHeader';
import AIChat from '../components/common/AIChat';
import ToastContainer from '../components/common/Toast';

const EXAMPLE_QUESTIONS = [
  { category: 'Curriculum', questions: ['What subjects are missing from the curriculum?', 'How can I improve the industry alignment score?', 'Which subjects have the most content overlap?'] },
  { category: 'Faculty', questions: ['Which faculty members are overloaded?', 'How should I distribute the teaching load?', 'Who can teach Machine Learning?'] },
  { category: 'Timetable', questions: ['Why were labs scheduled on Friday afternoons?', 'How is the optimization score calculated?', 'What is the best slot for theory subjects?'] },
  { category: 'Strategy', questions: ['Compare this curriculum with industry standards', 'What are the top 3 improvements to make?', 'How to create a GenAI specialization track?'] },
];

const CopilotPage = () => {
  const { activeProgram, selectProgram } = useTheme();
  const [programs, setPrograms] = useState([]);
  const [selectedId, setSelectedId] = useState(activeProgram?._id || '');
  const [context, setContext] = useState({});

  useEffect(() => {
    programService.getAll({ limit: 50 }).then(r => {
      const progs = r.data.data.programs || [];
      setPrograms(progs);
      if (!selectedId && progs.length > 0) setSelectedId(progs[0]._id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const prog = programs.find(p => p._id === selectedId);
    if (prog) {
      selectProgram(prog);
      setContext({
        programId: selectedId,
        programName: prog.name,
        degree: prog.degree,
        institution: prog.institution,
      });
      // Enrich context with analytics
      analyticsService.program(selectedId).then(r => {
        const data = r.data.data;
        setContext(prev => ({
          ...prev,
          subjectCount: data.subjects?.total,
          curriculumHealth: data.curriculumHealth?.score,
          industryAlignment: data.curriculumHealth?.industryAlignment,
          skillGapsCount: data.gapAnalysis?.skillGapsCount,
          criticalGaps: data.gapAnalysis?.criticalGaps,
        }));
      }).catch(() => {});
    }
  }, [selectedId, programs]);

  return (
    <>
      <ToastContainer />
      <PageHeader
        title="AI Academic Copilot"
        subtitle="Intelligent assistant for curriculum design, gap analysis, and academic strategy"
        actions={
          <select className="form-input-clean" style={{ width: 280 }} value={selectedId}
            onChange={e => setSelectedId(e.target.value)}>
            <option value="">Select program context…</option>
            {programs.map(p => <option key={p._id} value={p._id}>{p.degree} {p.name}</option>)}
          </select>
        }
      />

      <div className="row g-3">
        {/* Chat */}
        <div className="col-lg-8">
          <div className="card p-4" style={{ borderRadius: 10, minHeight: 600, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, paddingBottom: 14, borderBottom: '1px solid #E5E7EB' }}>
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#EDE9FE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="bi bi-stars" style={{ fontSize: 16, color: '#6366F1' }} />
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: '#111827' }}>AI Academic Copilot</div>
                <div style={{ fontSize: 11.5, color: '#10B981' }}>● Active · Powered by Gemini</div>
              </div>
              {selectedId && context.programName && (
                <div style={{ marginLeft: 'auto', background: '#F3F4F6', borderRadius: 20, padding: '3px 10px', fontSize: 11.5, color: '#374151' }}>
                  Context: {context.programName}
                </div>
              )}
            </div>
            <div style={{ flex: 1 }}>
              <AIChat context={context} />
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="col-lg-4">
          {/* Context card */}
          {selectedId && context.programName && (
            <div className="card p-3 mb-3" style={{ borderRadius: 10 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', marginBottom: 12 }}>Active Context</div>
              <div className="d-flex flex-column gap-2">
                {[
                  { label: 'Program', value: context.programName },
                  { label: 'Subjects', value: context.subjectCount ?? '—' },
                  { label: 'Curriculum Health', value: context.curriculumHealth ? `${context.curriculumHealth}/100` : '—' },
                  { label: 'Industry Alignment', value: context.industryAlignment ? `${context.industryAlignment}%` : '—' },
                  { label: 'Skill Gaps', value: context.skillGapsCount ?? '—' },
                  { label: 'Critical Gaps', value: context.criticalGaps ?? '—' },
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #F9FAFB' }}>
                    <span style={{ fontSize: 12, color: '#6B7280' }}>{item.label}</span>
                    <span style={{ fontSize: 12, fontWeight: 500, color: '#111827' }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Example questions */}
          <div className="card p-3" style={{ borderRadius: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', marginBottom: 12 }}>Example Questions</div>
            {EXAMPLE_QUESTIONS.map(cat => (
              <div key={cat.category} style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 10.5, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '.6px', marginBottom: 7 }}>{cat.category}</div>
                {cat.questions.map((q, i) => (
                  <div key={i} style={{ padding: '8px 10px', borderRadius: 7, background: '#FAFAF9', border: '1px solid #E5E7EB', marginBottom: 5, fontSize: 12, color: '#374151', cursor: 'pointer' }}
                    onClick={() => {/* handled inside AIChat via quick questions */}}>
                    <i className="bi bi-arrow-right-circle me-2" style={{ color: '#9CA3AF', fontSize: 11 }} />
                    {q}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default CopilotPage;
