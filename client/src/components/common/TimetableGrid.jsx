import React from 'react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DOMAIN_CLASS = {
  'AI/ML': 'theory', 'Data Science': 'theory', 'Mathematics': 'theory',
  'Foundation': 'tut', 'Software Engineering': 'tut', 'Cloud/DevOps': 'tut',
};

const TimetableGrid = ({ schedule = [], timeSlots = [], workingDays }) => {
  const days = workingDays || DAYS.slice(0, 5);
  const periods = timeSlots.length
    ? timeSlots
    : [1,2,3,4,5,6,7].map(p => ({ period: p, startTime: `${7+p}:00`, endTime: `${8+p}:00`, isBreak: p === 4 }));

  const getSlot = (day, period) =>
    schedule.find(s => s.day === day && s.period === period);

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 3 }}>
        <thead>
          <tr>
            <th style={{ width: 72, padding: '6px 8px', fontSize: 10.5, color: '#9CA3AF', fontWeight: 500 }} />
            {days.map(d => (
              <th key={d} style={{ padding: '6px 8px', fontSize: 10.5, color: '#6B7280', fontWeight: 500, textAlign: 'center', textTransform: 'uppercase', letterSpacing: '.5px' }}>{d.slice(0,3)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {periods.map(ts => (
            <tr key={ts.period}>
              <td style={{ padding: '3px 8px', fontSize: 10, color: '#9CA3AF', textAlign: 'right', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>
                {ts.startTime}
              </td>
              {days.map(day => {
                const slot = getSlot(day, ts.period);
                if (ts.isBreak) {
                  return <td key={day}><div className="tt-cell brk" style={{ minHeight: 28 }}><span style={{ fontSize: 9.5, color: '#9CA3AF' }}>Break</span></div></td>;
                }
                if (!slot || slot.isBreak) {
                  return <td key={day}><div className="tt-cell empty" /></td>;
                }
                if (slot.isFree) {
                  return <td key={day}><div className="tt-cell" style={{ background: '#F9FAFB' }} /></td>;
                }
                const cls = slot.subjectType === 'practical' ? 'lab' : DOMAIN_CLASS[slot.domain] || 'theory';
                return (
                  <td key={day}>
                    <div className={`tt-cell ${cls}`}>
                      <div className="tt-subj">{slot.subjectName || slot.subjectCode || '—'}</div>
                      {slot.facultyName && <div className="tt-faculty">{slot.facultyName.split(' ').slice(-1)[0]}</div>}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TimetableGrid;
