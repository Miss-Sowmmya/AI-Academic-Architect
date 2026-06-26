import React from 'react';
import { useNavigate } from 'react-router-dom';

const FEATURES = [
  { icon: 'bi-magic',        title: 'Graduate Goal Analysis',    desc: 'Describe the graduate you want to produce. AI extracts skills, roles, and domains automatically.' },
  { icon: 'bi-diagram-3',    title: 'Knowledge Graph',           desc: 'Visualize subject dependencies as an interactive graph with layer-based curriculum mapping.' },
  { icon: 'bi-radar',        title: 'Skill Gap Detection',       desc: 'Compare your curriculum against 2024 industry job descriptions and identify critical gaps.' },
  { icon: 'bi-calendar-week',title: 'Timetable Optimization',    desc: 'Generate conflict-free timetables with intelligent faculty and room allocation.' },
  { icon: 'bi-notebook',     title: 'Syllabus Generation',       desc: 'AI creates detailed unit-wise syllabi with outcomes, references, and assessment schemes.' },
  { icon: 'bi-chat-dots',    title: 'AI Academic Copilot',       desc: 'Ask anything about your curriculum. Get data-driven insights and action recommendations.' },
];

const LandingPage = () => {
  const navigate = useNavigate();
  return (
    <div style={{ fontFamily: 'Inter, system-ui, sans-serif', background: '#FAFAF9', minHeight: '100vh' }}>
      {/* Nav */}
      <nav style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '14px 40px', display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#111827', letterSpacing: '-.3px', flex: 1 }}>
          <i className="bi bi-mortarboard-fill me-2" style={{ color: '#374151' }} />Academic Architect
        </div>
        <button className="btn-ghost-custom btn-sm-custom" onClick={() => navigate('/login')}>Sign In</button>
        <button className="btn-primary-custom btn-sm-custom" onClick={() => navigate('/register')}>Get Started</button>
      </nav>

      {/* Hero */}
      <section style={{ maxWidth: 760, margin: '0 auto', padding: '80px 24px 56px', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#EDE9FE', color: '#4C1D95', padding: '4px 12px', borderRadius: 20, fontSize: 11.5, fontWeight: 500, marginBottom: 20 }}>
          <i className="bi bi-stars" />Powered by Google Gemini AI
        </div>
        <h1 style={{ fontSize: 42, fontWeight: 700, color: '#111827', lineHeight: 1.15, letterSpacing: '-.5px', marginBottom: 16 }}>
          Describe the graduate<br />you want to produce
        </h1>
        <p style={{ fontSize: 17, color: '#6B7280', lineHeight: 1.7, marginBottom: 32, maxWidth: 560, margin: '0 auto 32px' }}>
          AI Academic Architect automatically generates the complete curriculum, subjects, syllabus, knowledge graph, and optimized timetable.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn-primary-custom" style={{ padding: '10px 24px', fontSize: 14 }} onClick={() => navigate('/register')}>
            <i className="bi bi-arrow-right me-1" />Start Designing
          </button>
          <button className="btn-ghost-custom" style={{ padding: '10px 24px', fontSize: 14 }} onClick={() => navigate('/login')}>
            Sign In to Dashboard
          </button>
        </div>
      </section>

      {/* Example prompts */}
      <section style={{ background: '#fff', borderTop: '1px solid #E5E7EB', borderBottom: '1px solid #E5E7EB', padding: '32px 24px' }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <p style={{ fontSize: 11.5, fontWeight: 500, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '.8px', textAlign: 'center', marginBottom: 16 }}>Try asking</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
            {['"Create a curriculum for AI Engineers"','"Analyze my B.Tech IT curriculum"','"Design a Full Stack Developer program"','"Build a Cybersecurity Analyst pathway"'].map((ex, i) => (
              <div key={i} style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: 8, padding: '8px 14px', fontSize: 12.5, color: '#374151', cursor: 'pointer' }}
                onClick={() => navigate('/register')}>
                {ex}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ maxWidth: 960, margin: '0 auto', padding: '64px 24px' }}>
        <h2 style={{ fontSize: 24, fontWeight: 600, color: '#111827', textAlign: 'center', marginBottom: 8 }}>Everything your academic team needs</h2>
        <p style={{ fontSize: 14, color: '#6B7280', textAlign: 'center', marginBottom: 48 }}>One platform from graduate vision to published timetable.</p>
        <div className="row g-3">
          {FEATURES.map((f, i) => (
            <div className="col-md-6 col-lg-4" key={i}>
              <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 12, padding: '20px 22px', height: '100%' }}>
                <div style={{ width: 38, height: 38, borderRadius: 9, background: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <i className={`bi ${f.icon}`} style={{ fontSize: 17, color: '#374151' }} />
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 6 }}>{f.title}</div>
                <div style={{ fontSize: 13, color: '#6B7280', lineHeight: 1.6 }}>{f.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ background: '#111827', padding: '56px 24px', textAlign: 'center' }}>
        <h2 style={{ fontSize: 26, fontWeight: 600, color: '#fff', marginBottom: 10 }}>Ready to transform your curriculum?</h2>
        <p style={{ fontSize: 14, color: '#9CA3AF', marginBottom: 28 }}>Join academic institutions already using AI Academic Architect.</p>
        <button className="btn-primary-custom" style={{ background: '#fff', color: '#111827', padding: '11px 28px', fontSize: 14 }} onClick={() => navigate('/register')}>
          Get Started Free
        </button>
      </section>

      <footer style={{ padding: '20px 40px', textAlign: 'center', fontSize: 12, color: '#9CA3AF', borderTop: '1px solid #E5E7EB' }}>
        © {new Date().getFullYear()} AI Academic Architect · Built with Google Gemini AI
      </footer>
    </div>
  );
};

export default LandingPage;
