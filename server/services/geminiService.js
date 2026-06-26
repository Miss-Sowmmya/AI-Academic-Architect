'use strict';

const { getGeminiModel, GENERATION_CONFIG, SAFETY_SETTINGS } = require('../config/gemini');

/**
 * Safe JSON parse from Gemini response text
 */
const parseJSON = (text) => {
  const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  return JSON.parse(cleaned);
};

/**
 * Call Gemini with a prompt and return parsed JSON
 */
const callGemini = async (prompt, expectJSON = true) => {
  const model = getGeminiModel('gemini-2.5-flash');
  const result = await model.generateContent({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: GENERATION_CONFIG,
    safetySettings: SAFETY_SETTINGS,
  });

  const response = result.response;
  const text = response.text();

  if (!expectJSON) return text;

  try {
    return parseJSON(text);
  } catch {
    const jsonMatch = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    throw new Error('Failed to parse Gemini response as JSON. Raw: ' + text.slice(0, 300));
  }
};

// ─── Graduate Goal Analysis ──────────────────────────────────────────────────

const analyzeGraduateGoal = async (goal, context = {}) => {
  const prompt = `
You are an expert academic curriculum designer and AI education specialist.

Analyze the following graduate production goal and extract structured information.

GRADUATE GOAL: "${goal}"
CONTEXT: ${JSON.stringify(context)}

Return ONLY a valid JSON object (no markdown, no explanation) with this exact structure:
{
  "graduateTitle": "string — short title e.g. 'AI Engineer'",
  "visionStatement": "string — 2-3 sentences describing the graduate",
  "targetIndustries": ["array of 3-6 industry domains"],
  "targetRoles": ["array of 5-8 specific job roles"],
  "requiredSkills": [
    {
      "name": "skill name",
      "category": "technical|soft|domain|tool|language|framework|platform",
      "proficiencyLevel": "beginner|intermediate|advanced|expert",
      "industryDemand": 85,
      "isCritical": true
    }
  ],
  "coreCompetencies": [
    { "name": "competency", "description": "description" }
  ],
  "programOutcomes": [
    { "code": "PO1", "description": "outcome description" }
  ],
  "industryAlignmentScore": 85,
  "recommendedSemesters": 8,
  "recommendedCredits": 192,
  "keyDomains": ["domain1", "domain2"]
}

Include 15-25 required skills. Cover technical, soft, and tool skills. Be realistic and industry-focused.
`;
  return callGemini(prompt);
};

// ─── Curriculum Generation ───────────────────────────────────────────────────

const generateCurriculum = async (graduateProfile, program) => {
  const prompt = `
You are a senior academic curriculum designer with expertise in creating industry-aligned university programs.

PROGRAM: ${program.degree} ${program.name || program.specialization}
DURATION: ${program.duration?.years} years, ${program.duration?.semesters} semesters
GRADUATE VISION: ${graduateProfile.visionStatement}
TARGET INDUSTRIES: ${graduateProfile.targetIndustries?.join(', ')}
REQUIRED SKILLS: ${graduateProfile.requiredSkills?.map((s) => s.name).join(', ')}

Generate a complete semester-wise subject plan. Return ONLY a valid JSON object:
{
  "subjects": [
    {
      "name": "Subject Full Name",
      "shortName": "Short Name",
      "code": "CS101",
      "semester": 1,
      "credits": 4,
      "type": "core|elective|lab|project|seminar",
      "category": "theory|practical|theory_practical|project",
      "domain": "AI/ML|Software Engineering|Mathematics|Data Science|Cloud/DevOps|Security|Networks|Database|Foundation|Human Sciences|Management|Research|Other",
      "hoursPerWeek": 4,
      "creditBreakdown": { "lecture": 3, "tutorial": 1, "practical": 0 },
      "prerequisites": ["Subject Name that must come before"],
      "skills": [{"name": "skill", "level": "introduce|develop|master"}],
      "industryDemand": 85,
      "learningOutcomes": [{"code": "CO1", "description": "outcome", "bloomsLevel": "apply"}],
      "assessmentPattern": {"continuous": 40, "endSemester": 60}
    }
  ],
  "totalSubjects": 42,
  "totalCredits": 192,
  "semesterSummary": [
    { "semester": 1, "subjectCount": 5, "credits": 22, "focus": "Foundation" }
  ]
}

Create ${program.duration?.semesters || 8} semesters of subjects. 
Semester 1-2: Foundation. Semester 3-4: Core. Semester 5-6: Advanced. Semester 7-8: Specialization/Capstone.
Include labs as separate subjects. Include at least 2 electives. Include a final year project.
`;
  return callGemini(prompt);
};

// ─── Syllabus Generation ─────────────────────────────────────────────────────

const generateSyllabus = async (subject) => {
  const prereqNames = subject.prerequisites?.map((p) => p.subjectId?.name || p.subjectName).filter(Boolean).join(', ') || 'None';

  const prompt = `
You are an expert academic syllabus designer following university curriculum standards.

SUBJECT: ${subject.name}
CODE: ${subject.code || 'TBD'}
SEMESTER: ${subject.semester}
CREDITS: ${subject.credits}
TYPE: ${subject.category}
DOMAIN: ${subject.domain}
PREREQUISITES: ${prereqNames}
LECTURE HOURS: ${subject.creditBreakdown?.lecture * 15 || 45}
TUTORIAL HOURS: ${subject.creditBreakdown?.tutorial * 15 || 15}

Generate a complete syllabus. Return ONLY a valid JSON object:
{
  "version": "1.0",
  "courseObjectives": ["objective 1", "objective 2", "objective 3"],
  "totalHours": { "lecture": 45, "tutorial": 15, "practical": 0 },
  "units": [
    {
      "unitNumber": 1,
      "title": "Unit Title",
      "hours": 10,
      "topics": [
        {
          "name": "Topic Name",
          "subtopics": ["subtopic1", "subtopic2"],
          "hours": 2
        }
      ],
      "learningOutcomes": ["Students will be able to..."],
      "references": ["Reference 1"]
    }
  ],
  "textBooks": [
    {
      "title": "Book Title",
      "author": "Author Name",
      "publisher": "Publisher",
      "year": 2023,
      "edition": "3rd"
    }
  ],
  "referenceBooks": [
    { "title": "Ref Book", "author": "Author", "publisher": "Publisher", "year": 2022 }
  ],
  "onlineResources": [
    { "platform": "Coursera", "url": "https://coursera.org", "description": "Related course" }
  ],
  "assessmentScheme": {
    "internalMarks": 40,
    "externalMarks": 60,
    "components": [
      { "name": "Assignment 1", "marks": 10, "frequency": "Once" },
      { "name": "Mid-term Test", "marks": 15, "frequency": "Once" },
      { "name": "Quiz", "marks": 5, "frequency": "Twice" },
      { "name": "Attendance", "marks": 10, "frequency": "Continuous" }
    ]
  },
  "mappingWithProgramOutcomes": [
    { "poCode": "PO1", "correlationLevel": "H" },
    { "poCode": "PO2", "correlationLevel": "M" }
  ]
}

Create 5 units with 8-12 hours each. Be specific and include real industry-relevant topics.
`;
  return callGemini(prompt);
};

// ─── Knowledge Graph ─────────────────────────────────────────────────────────

const generateKnowledgeGraphData = async (subjects) => {
  const subjectList = subjects.map((s) => ({
    id: s._id.toString(),
    name: s.name,
    semester: s.semester,
    domain: s.domain,
    prerequisites: s.prerequisites?.map((p) => p.subjectName) || [],
  }));

  const prompt = `
You are an expert in academic knowledge mapping and curriculum dependency analysis.

SUBJECTS LIST:
${JSON.stringify(subjectList, null, 2)}

Analyze the subject list and generate a knowledge dependency graph. Return ONLY a valid JSON object:
{
  "nodes": [
    {
      "id": "use the subject id from the list",
      "label": "Subject Name",
      "type": "foundation|core|applied|specialization|advanced|capstone",
      "domain": "domain name",
      "semester": 1,
      "layer": 1,
      "position": { "x": 100, "y": 100 },
      "metadata": { "credits": 4, "industryDemand": 85, "complexity": 3 }
    }
  ],
  "edges": [
    {
      "id": "e1",
      "source": "source_subject_id",
      "target": "target_subject_id",
      "type": "prerequisite|recommended|extends",
      "weight": 0.9,
      "label": "required before"
    }
  ],
  "layers": [
    {
      "layerNumber": 1,
      "name": "Foundation",
      "description": "Core programming and mathematics foundation",
      "nodeCount": 5,
      "semesterRange": { "from": 1, "to": 2 }
    }
  ],
  "metrics": {
    "totalNodes": 42,
    "totalEdges": 80,
    "averageConnectivity": 1.9,
    "prerequisiteCoverage": 91,
    "layerCount": 6
  }
}

Position nodes: x increases with layers (0-600), y distributes subjects within layer.
Group into 4-6 logical layers from Foundation to Capstone.
Create meaningful prerequisite edges based on subject names and domains.
`;
  return callGemini(prompt);
};

// ─── Gap Analysis ────────────────────────────────────────────────────────────

const generateGapAnalysis = async (subjects, graduateProfile) => {
  const subjectSkills = subjects.flatMap((s) => s.skills?.map((sk) => sk.name) || []);
  const uniqueSubjectSkills = [...new Set(subjectSkills)];
  const requiredSkills = graduateProfile?.requiredSkills?.map((s) => s.name) || [];

  const prompt = `
You are an expert academic curriculum analyst and industry alignment specialist.

CURRICULUM SKILLS COVERED:
${uniqueSubjectSkills.join(', ')}

PROGRAM REQUIRED SKILLS (from graduate profile):
${requiredSkills.join(', ')}

SUBJECTS IN CURRICULUM:
${subjects.map((s) => `${s.name} (Sem ${s.semester}, ${s.domain})`).join('\n')}

Perform a comprehensive gap analysis. Return ONLY a valid JSON object:
{
  "benchmarkSource": "2024 Industry Job Description Analysis & Peer Curriculum Review",
  "skillGaps": [
    {
      "skillName": "MLOps",
      "category": "tool|technical|domain|soft|emerging",
      "priority": "critical|high|medium|low",
      "industryDemandPercent": 89,
      "curriculumCoveragePercent": 10,
      "gapScore": 79,
      "description": "Found in X% of job descriptions for this role",
      "recommendedAction": "Add MLOps subject or expand existing cloud subject",
      "targetSemester": 5,
      "creditImpact": 3,
      "relatedSubjects": ["Cloud Computing"],
      "sources": ["LinkedIn JDs 2024", "IEEE Curriculum Report"]
    }
  ],
  "subjectOverlaps": [
    {
      "subject1": "Data Mining",
      "subject2": "Machine Learning",
      "overlapPercent": 38,
      "overlappingTopics": ["Classification", "Clustering"],
      "recommendation": "Merge Data Mining into ML Fundamentals",
      "severity": "critical|moderate|minor"
    }
  ],
  "missingDomains": [
    {
      "domain": "MLOps",
      "description": "No dedicated MLOps/DevOps for AI coverage",
      "priority": "critical"
    }
  ],
  "scores": {
    "curriculumHealth": 78,
    "industryAlignment": 82,
    "skillCoverage": 74,
    "overlapScore": 88,
    "overallScore": 80
  },
  "recommendations": [
    {
      "priority": "critical|high|medium|low",
      "action": "Add MLOps & Model Deployment as core subject",
      "impact": "Closes the highest-demand gap in AI engineering",
      "effort": "medium"
    }
  ]
}

Identify 5-10 real skill gaps, 2-4 subject overlaps, and 8-12 actionable recommendations.
Be specific and industry-focused. Reference real tools, frameworks, and platforms.
`;
  return callGemini(prompt);
};

// ─── Academic Recommendations ────────────────────────────────────────────────

const getAcademicRecommendations = async (programData) => {
  const prompt = `
You are an expert AI academic advisor for university programs.

PROGRAM DATA:
${JSON.stringify(programData, null, 2)}

Generate targeted academic improvement recommendations. Return ONLY a valid JSON object:
{
  "recommendations": [
    {
      "category": "curriculum|timetable|faculty|student|resource",
      "priority": "critical|high|medium|low",
      "title": "Short recommendation title",
      "description": "Detailed description of the recommendation",
      "expectedImpact": "Expected outcome if implemented",
      "implementationSteps": ["Step 1", "Step 2"],
      "estimatedEffort": "1 week|1 month|1 semester",
      "kpiImpact": { "metric": "Industry Alignment Score", "improvement": "+8%" }
    }
  ],
  "executiveSummary": "2-3 sentence overall assessment",
  "priorityActions": ["Top action 1", "Top action 2", "Top action 3"]
}

Generate 6-10 specific, actionable recommendations.
`;
  return callGemini(prompt);
};

// ─── Copilot Chat ────────────────────────────────────────────────────────────

const chatWithCopilot = async (message, context = {}) => {
  const prompt = `
You are the AI Academic Architect Copilot — an intelligent assistant for academic planners and deans.
You help with curriculum design, timetabling, gap analysis, and academic strategy.

CURRENT CONTEXT:
${JSON.stringify(context, null, 2)}

USER MESSAGE: "${message}"

Respond as a knowledgeable academic advisor. Be specific, data-driven, and actionable.
If the context contains curriculum data, reference specific subjects, scores, and metrics.
Keep the response concise but comprehensive (200-400 words max).
Do NOT return JSON — return natural conversational text.
`;
  return callGemini(prompt, false);
};

// ─── Full Pipeline ───────────────────────────────────────────────────────────

const runFullPipeline = async (goal, program) => {
  const steps = [];

  const track = (step, name) => {
    steps.push({ step, name, status: 'completed', completedAt: new Date() });
  };

  const goalAnalysis = await analyzeGraduateGoal(goal, { program: program.name });
  track(1, 'Analyzing graduate goal');

  const curriculum = await generateCurriculum(goalAnalysis, program);
  track(2, 'Generating curriculum');

  return { goalAnalysis, curriculum, processingSteps: steps };
};

module.exports = {
  analyzeGraduateGoal,
  generateCurriculum,
  generateSyllabus,
  generateKnowledgeGraphData,
  generateGapAnalysis,
  getAcademicRecommendations,
  chatWithCopilot,
  runFullPipeline,
  callGemini,
};
