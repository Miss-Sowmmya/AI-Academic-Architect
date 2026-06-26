import React, { useState, useRef, useEffect } from 'react';
import { aiService } from '../../services';
import { toast } from './Toast';

const QUICK = [
  'What subjects are missing from the curriculum?',
  'Why was MLOps recommended?',
  'Which faculty members are overloaded?',
  'How is industry alignment calculated?',
  'Suggest a GenAI specialization path',
];

const AIChat = ({ context = {} }) => {
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Hello! I\'m your AI Academic Copilot. I can help you with curriculum design, gap analysis, timetables, and academic strategy. What would you like to explore?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async (text) => {
    const msg = text || input.trim();
    if (!msg) return;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: msg }]);
    setLoading(true);
    try {
      const res = await aiService.chat({ message: msg, context });
      setMessages(prev => [...prev, { role: 'ai', text: res.data.data.reply }]);
    } catch {
      toast.error('AI Copilot is unavailable. Check your Gemini API key.');
      setMessages(prev => [...prev, { role: 'ai', text: '⚠️ Unable to reach AI service. Please check your configuration.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: m.role === 'user' ? 'row-reverse' : 'row', gap: 8, alignItems: 'flex-end' }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, ...(m.role === 'ai' ? { background: '#EDE9FE', color: '#6366F1' } : { background: '#374151', color: '#fff' }) }}>
              {m.role === 'ai' ? 'AI' : 'U'}
            </div>
            <div className={m.role === 'ai' ? 'chat-bubble-ai' : 'chat-bubble-user'}
              style={{ whiteSpace: 'pre-wrap' }}
              dangerouslySetInnerHTML={{ __html: m.text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br/>') }}
            />
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#EDE9FE', color: '#6366F1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600 }}>AI</div>
            <div className="chat-bubble-ai">
              <div style={{ display: 'flex', gap: 4 }}>
                {[0,1,2].map(j => (
                  <div key={j} style={{ width: 6, height: 6, borderRadius: '50%', background: '#9CA3AF', animation: `bounce .8s ${j*.15}s infinite` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick questions */}
      <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: 10, marginBottom: 8 }}>
        <div style={{ fontSize: 10.5, color: '#9CA3AF', marginBottom: 6, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '.5px' }}>Quick Questions</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {QUICK.map((q, i) => (
            <button key={i} className="chip" style={{ fontSize: 11 }} onClick={() => send(q)} disabled={loading}>{q}</button>
          ))}
        </div>
      </div>

      {/* Input */}
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          className="form-input-clean"
          placeholder="Ask about curriculum, timetable, faculty, or academic strategy…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
          disabled={loading}
          style={{ flex: 1, fontSize: 13 }}
        />
        <button className="btn-primary-custom" onClick={() => send()} disabled={loading || !input.trim()}>
          <i className="bi bi-send" />
        </button>
      </div>
    </div>
  );
};

export default AIChat;
