import React from 'react';

const STEPS = [
  { name: 'Analyzing graduate goal',        detail: 'Parsing vision statement and extracting graduate attributes' },
  { name: 'Identifying required skills',    detail: 'Mapping technical and soft skills from industry benchmarks' },
  { name: 'Building knowledge graph',       detail: 'Creating subject nodes and dependency edges' },
  { name: 'Generating curriculum structure',detail: 'Designing semester-wise academic pathway' },
  { name: 'Generating subject recommendations', detail: 'Recommending subjects with credit weightings' },
  { name: 'Generating syllabus content',    detail: 'Producing unit-wise syllabi for all subjects' },
  { name: 'Designing assessment framework', detail: 'Creating evaluation rubrics and assignment guidelines' },
  { name: 'Generating timetable',           detail: 'Optimizing schedules and resolving faculty conflicts' },
  { name: 'Performing gap analysis',        detail: 'Comparing against industry standards and peer institutions' },
  { name: 'Creating final academic plan',   detail: 'Compiling comprehensive academic blueprint' },
];

const PipelineVisualizer = ({ currentStep = 0, completedSteps = [], failedSteps = [] }) => (
  <div>
    {STEPS.map((step, i) => {
      const stepNum = i + 1;
      const isDone   = completedSteps.includes(stepNum) || stepNum < currentStep;
      const isActive = stepNum === currentStep;
      const isFailed = failedSteps.includes(stepNum);
      const isPending= !isDone && !isActive && !isFailed;

      let dotClass = 'step-dot';
      if (isDone)    dotClass += ' done';
      else if (isFailed) dotClass += ' failed';
      else if (isActive) dotClass += ' active';
      else           dotClass += ' pending';

      return (
        <div key={i} className="pipeline-step">
          <div className={dotClass}>
            {isDone    && <i className="bi bi-check" style={{ fontSize: 12 }} />}
            {isFailed  && <i className="bi bi-x"     style={{ fontSize: 12 }} />}
            {isActive  && <span style={{ fontSize: 10 }}>⟳</span>}
            {isPending && <span style={{ fontSize: 10 }}>{stepNum}</span>}
          </div>
          <div style={{ paddingTop: 4 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: isPending ? '#9CA3AF' : '#111827' }}>{step.name}</div>
            {(isDone || isActive) && (
              <div style={{ fontSize: 11.5, color: '#6B7280', marginTop: 2 }}>{step.detail}</div>
            )}
            {isDone && (
              <div style={{ fontSize: 10.5, color: '#10B981', marginTop: 2 }}>
                <i className="bi bi-check-circle me-1" />Completed
              </div>
            )}
            {isFailed && (
              <div style={{ fontSize: 10.5, color: '#EF4444', marginTop: 2 }}>
                <i className="bi bi-x-circle me-1" />Failed — retrying…
              </div>
            )}
          </div>
        </div>
      );
    })}
  </div>
);

export default PipelineVisualizer;
