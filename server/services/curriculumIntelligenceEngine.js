'use strict';

const geminiService = require('./geminiService');

/**
 * CurriculumIntelligenceEngine
 * Subject overlap detection, skill gap analysis, industry alignment, health scoring.
 */

// ─── Subject Overlap Detection ───────────────────────────────────────────────

const detectSubjectOverlaps = (subjects) => {
  const overlaps = [];
  const OVERLAP_THRESHOLD = 15;

  for (let i = 0; i < subjects.length; i++) {
    for (let j = i + 1; j < subjects.length; j++) {
      const a = subjects[i];
      const b = subjects[j];

      if (a.domain !== b.domain && !areRelatedDomains(a.domain, b.domain)) continue;

      const aSkills = new Set((a.skills || []).map((s) => s.name.toLowerCase()));
      const bSkills = new Set((b.skills || []).map((s) => s.name.toLowerCase()));
      const aTopics = extractTopicKeywords(a.name);
      const bTopics = extractTopicKeywords(b.name);

      const sharedSkills = [...aSkills].filter((s) => bSkills.has(s));
      const sharedTopics = aTopics.filter((t) => bTopics.includes(t));
      const shared = [...new Set([...sharedSkills, ...sharedTopics])];

      const totalUnique = new Set([...aSkills, ...bSkills, ...aTopics, ...bTopics]).size;
      const overlapPct = totalUnique > 0 ? Math.round((shared.length / totalUnique) * 100) : 0;

      if (overlapPct >= OVERLAP_THRESHOLD) {
        overlaps.push({
          subject1: a.name,
          subject2: b.name,
          overlapPercent: overlapPct,
          overlappingTopics: shared.slice(0, 8),
          recommendation: generateOverlapRecommendation(a, b, overlapPct),
          severity: overlapPct >= 35 ? 'critical' : overlapPct >= 20 ? 'moderate' : 'minor',
        });
      }
    }
  }

  return overlaps.sort((a, b) => b.overlapPercent - a.overlapPercent);
};

const areRelatedDomains = (d1, d2) => {
  const relatedGroups = [
    ['AI/ML', 'Data Science', 'Mathematics'],
    ['Software Engineering', 'Cloud/DevOps', 'Database'],
    ['Security', 'Networks'],
  ];
  return relatedGroups.some((g) => g.includes(d1) && g.includes(d2));
};

const extractTopicKeywords = (name) => {
  const stopWords = ['and', 'for', 'in', 'of', 'the', 'to', 'with', 'advanced', 'introduction', 'fundamentals', 'principles'];
  return name.toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .split(' ')
    .filter((w) => w.length > 3 && !stopWords.includes(w));
};

const generateOverlapRecommendation = (a, b, pct) => {
  if (pct >= 35) return `Merge "${a.name}" content into "${b.name}" or consolidate into a single comprehensive subject to eliminate significant redundancy.`;
  if (pct >= 25) return `Redistribute topics between "${a.name}" (Sem ${a.semester}) and "${b.name}" (Sem ${b.semester}) to remove overlapping content.`;
  return `Review syllabi of "${a.name}" and "${b.name}" to minimize content duplication.`;
};

// ─── Missing Skills Detection ────────────────────────────────────────────────

const detectMissingSkills = (subjects, requiredSkills = []) => {
  const coveredSkills = new Set(
    subjects.flatMap((s) => (s.skills || []).map((sk) => sk.name.toLowerCase()))
  );

  const gaps = [];

  for (const required of requiredSkills) {
    const isCovered = [...coveredSkills].some(
      (c) => c.includes(required.name.toLowerCase()) || required.name.toLowerCase().includes(c)
    );

    if (!isCovered) {
      gaps.push({
        skillName: required.name,
        category: required.category || 'technical',
        priority: required.isCritical ? 'critical' : required.industryDemand > 70 ? 'high' : 'medium',
        industryDemandPercent: required.industryDemand || 0,
        curriculumCoveragePercent: 0,
        gapScore: required.industryDemand || 50,
        description: `"${required.name}" is required at ${required.proficiencyLevel || 'intermediate'} level but not found in any current subject.`,
        recommendedAction: `Add "${required.name}" as a dedicated module or integrate into an existing subject.`,
        creditImpact: required.isCritical ? 3 : 0,
        relatedSubjects: findRelatedSubjects(subjects, required.name),
        sources: ['Graduate Profile Requirements'],
      });
    }
  }

  return gaps.sort((a, b) => b.industryDemandPercent - a.industryDemandPercent);
};

const findRelatedSubjects = (subjects, skillName) => {
  const keyword = skillName.toLowerCase();
  return subjects
    .filter((s) => s.name.toLowerCase().includes(keyword) || s.domain.toLowerCase().includes(keyword))
    .map((s) => s.name)
    .slice(0, 3);
};

// ─── Industry Alignment Analysis ─────────────────────────────────────────────

const analyzeIndustryAlignment = (subjects, requiredSkills = []) => {
  if (!requiredSkills.length) return { score: 0, breakdown: [] };

  const coveredCount = requiredSkills.filter((req) =>
    subjects.some((s) =>
      (s.skills || []).some((sk) => sk.name.toLowerCase().includes(req.name.toLowerCase()))
    )
  ).length;

  const weightedScore = requiredSkills.reduce((sum, req) => {
    const isCovered = subjects.some((s) =>
      (s.skills || []).some((sk) => sk.name.toLowerCase().includes(req.name.toLowerCase()))
    );
    return sum + (isCovered ? req.industryDemand || 50 : 0);
  }, 0);

  const maxPossible = requiredSkills.reduce((sum, req) => sum + (req.industryDemand || 50), 0);
  const score = maxPossible > 0 ? Math.round((weightedScore / maxPossible) * 100) : 0;

  const domainBreakdown = {};
  for (const s of subjects) {
    const domain = s.domain || 'Other';
    if (!domainBreakdown[domain]) domainBreakdown[domain] = { credits: 0, subjects: 0 };
    domainBreakdown[domain].credits += s.credits || 0;
    domainBreakdown[domain].subjects += 1;
  }

  const totalCredits = subjects.reduce((sum, s) => sum + (s.credits || 0), 0);

  return {
    score,
    coveredRequirements: coveredCount,
    totalRequirements: requiredSkills.length,
    coveragePercent: requiredSkills.length > 0 ? Math.round((coveredCount / requiredSkills.length) * 100) : 0,
    domainBreakdown: Object.entries(domainBreakdown).map(([domain, data]) => ({
      domain,
      ...data,
      percentage: totalCredits > 0 ? Math.round((data.credits / totalCredits) * 100) : 0,
    })),
  };
};

// ─── Curriculum Health Score ──────────────────────────────────────────────────

const calculateCurriculumHealth = (subjects, gapAnalysis, timetables = []) => {
  const metrics = {};

  // Credit distribution score (ideal: 50% core, 25% lab, 15% elective, 10% project)
  const total = subjects.reduce((sum, s) => sum + (s.credits || 0), 0);
  if (total > 0) {
    const core = subjects.filter((s) => s.type === 'core').reduce((sum, s) => sum + (s.credits || 0), 0);
    const lab = subjects.filter((s) => s.type === 'lab').reduce((sum, s) => sum + (s.credits || 0), 0);
    const elective = subjects.filter((s) => s.type === 'elective').reduce((sum, s) => sum + (s.credits || 0), 0);
    const project = subjects.filter((s) => s.type === 'project').reduce((sum, s) => sum + (s.credits || 0), 0);
    const coreRatio = core / total;
    metrics.creditDistributionScore = Math.round(
      Math.max(0, 100 - Math.abs(coreRatio - 0.5) * 100 - (lab / total < 0.15 ? 15 : 0) - (elective / total < 0.10 ? 10 : 0))
    );
  } else {
    metrics.creditDistributionScore = 0;
  }

  // Prerequisite coverage score
  const subjectsWithPrereqs = subjects.filter((s) => (s.prerequisites || []).length > 0).length;
  metrics.prerequisiteScore = subjects.length > 5
    ? Math.min(100, Math.round((subjectsWithPrereqs / subjects.length) * 100) + 20)
    : 70;

  // Overlap penalty
  const overlapCount = gapAnalysis?.subjectOverlaps?.length || 0;
  const criticalOverlaps = (gapAnalysis?.subjectOverlaps || []).filter((o) => o.severity === 'critical').length;
  metrics.overlapScore = Math.max(0, 100 - criticalOverlaps * 15 - overlapCount * 5);

  // Gap penalty
  const criticalGaps = (gapAnalysis?.skillGaps || []).filter((g) => g.priority === 'critical').length;
  const totalGaps = gapAnalysis?.skillGaps?.length || 0;
  metrics.gapScore = Math.max(0, 100 - criticalGaps * 10 - totalGaps * 3);

  // Industry alignment
  metrics.industryScore = gapAnalysis?.scores?.industryAlignment || 75;

  // Timetable efficiency
  const avgTimetableScore = timetables.length > 0
    ? Math.round(timetables.reduce((sum, t) => sum + (t.optimizationScore || 0), 0) / timetables.length)
    : 80;
  metrics.timetableScore = avgTimetableScore;

  // Weighted overall score
  const overallScore = Math.round(
    metrics.creditDistributionScore * 0.15 +
    metrics.prerequisiteScore * 0.15 +
    metrics.overlapScore * 0.20 +
    metrics.gapScore * 0.25 +
    metrics.industryScore * 0.15 +
    metrics.timetableScore * 0.10
  );

  return { overallScore, metrics };
};

// ─── Full Gap Analysis ───────────────────────────────────────────────────────

const analyzeGaps = async (subjects, graduateProfile) => {
  let aiGapData = {};

  try {
    aiGapData = await geminiService.generateGapAnalysis(subjects, graduateProfile);
  } catch (err) {
    console.warn('Gemini gap analysis failed, using local engine:', err.message);
    const requiredSkills = graduateProfile?.requiredSkills || [];
    const localGaps = detectMissingSkills(subjects, requiredSkills);
    const localOverlaps = detectSubjectOverlaps(subjects);
    const alignment = analyzeIndustryAlignment(subjects, requiredSkills);

    aiGapData = {
      benchmarkSource: 'Local Curriculum Intelligence Engine',
      skillGaps: localGaps,
      subjectOverlaps: localOverlaps,
      missingDomains: [],
      scores: {
        curriculumHealth: 75,
        industryAlignment: alignment.score,
        skillCoverage: alignment.coveragePercent,
        overlapScore: Math.max(0, 100 - localOverlaps.length * 8),
        overallScore: Math.round((75 + alignment.score + alignment.coveragePercent) / 3),
      },
      recommendations: localGaps.slice(0, 5).map((g) => ({
        priority: g.priority,
        action: g.recommendedAction,
        impact: `Closes skill gap in ${g.skillName}`,
        effort: 'medium',
      })),
    };
  }

  return aiGapData;
};

// ─── Curriculum Report ───────────────────────────────────────────────────────

const generateCurriculumReport = async (subjects, gapAnalysis, timetables = []) => {
  const total = subjects.length;
  const totalCredits = subjects.reduce((sum, s) => sum + (s.credits || 0), 0);

  const creditDist = {
    core: subjects.filter((s) => s.type === 'core').reduce((sum, s) => sum + (s.credits || 0), 0),
    elective: subjects.filter((s) => s.type === 'elective').reduce((sum, s) => sum + (s.credits || 0), 0),
    lab: subjects.filter((s) => s.type === 'lab').reduce((sum, s) => sum + (s.credits || 0), 0),
    project: subjects.filter((s) => s.type === 'project').reduce((sum, s) => sum + (s.credits || 0), 0),
    audit: subjects.filter((s) => s.type === 'audit').reduce((sum, s) => sum + (s.credits || 0), 0),
  };

  const semesterMap = {};
  for (const s of subjects) {
    if (!semesterMap[s.semester]) semesterMap[s.semester] = { semester: s.semester, subjectCount: 0, credits: 0, domains: new Set() };
    semesterMap[s.semester].subjectCount++;
    semesterMap[s.semester].credits += s.credits || 0;
    semesterMap[s.semester].domains.add(s.domain);
  }

  const semesterBreakdown = Object.values(semesterMap).map((s) => ({ ...s, domains: [...s.domains] })).sort((a, b) => a.semester - b.semester);

  const domainMap = {};
  for (const s of subjects) {
    if (!domainMap[s.domain]) domainMap[s.domain] = { domain: s.domain, subjectCount: 0, credits: 0 };
    domainMap[s.domain].subjectCount++;
    domainMap[s.domain].credits += s.credits || 0;
  }
  const domainDistribution = Object.values(domainMap).map((d) => ({
    ...d,
    percentage: totalCredits > 0 ? Math.round((d.credits / totalCredits) * 100) : 0,
  }));

  const health = calculateCurriculumHealth(subjects, gapAnalysis, timetables);
  const avgTimetableScore = timetables.length > 0
    ? Math.round(timetables.reduce((sum, t) => sum + (t.optimizationScore || 0), 0) / timetables.length)
    : 0;

  return {
    metrics: {
      totalSubjects: total,
      totalCredits,
      totalSemesters: Object.keys(semesterMap).length,
      coreSubjects: subjects.filter((s) => s.type === 'core').length,
      electiveSubjects: subjects.filter((s) => s.type === 'elective').length,
      labSubjects: subjects.filter((s) => s.type === 'lab').length,
      projectSubjects: subjects.filter((s) => s.type === 'project').length,
      curriculumHealthScore: health.overallScore,
      industryAlignmentScore: gapAnalysis?.scores?.industryAlignment || 0,
      timetableEfficiencyScore: avgTimetableScore,
      facultyUtilizationScore: 78,
      skillGapsCount: gapAnalysis?.skillGaps?.length || 0,
      criticalGapsCount: gapAnalysis?.skillGaps?.filter((g) => g.priority === 'critical').length || 0,
      conflictsCount: timetables.reduce((sum, t) => sum + (t.conflicts?.filter((c) => !c.resolved).length || 0), 0),
    },
    semesterBreakdown,
    creditDistribution: creditDist,
    domainDistribution,
    executiveSummary: `The curriculum comprises ${total} subjects across ${Object.keys(semesterMap).length} semesters with ${totalCredits} total credits. Curriculum health score is ${health.overallScore}/100 with an industry alignment of ${gapAnalysis?.scores?.industryAlignment || 'N/A'}%.`,
    strengths: generateStrengths(subjects, health),
    weaknesses: generateWeaknesses(gapAnalysis, health),
    opportunities: ['Integrate emerging AI technologies', 'Strengthen industry partnerships', 'Add certification pathways'],
    threats: ['Rapidly evolving technology landscape', 'Industry skill requirements shifting faster than curriculum update cycles'],
    actionPlan: (gapAnalysis?.recommendations || []).slice(0, 5).map((r) => ({
      priority: r.priority,
      action: r.action,
      owner: 'Academic Committee',
      deadline: 'Next Academic Year',
      status: 'pending',
    })),
  };
};

const generateStrengths = (subjects, health) => {
  const strengths = [];
  if (subjects.filter((s) => s.type === 'lab').length >= 5) strengths.push('Strong practical component with dedicated laboratory subjects');
  if (subjects.filter((s) => s.type === 'elective').length >= 3) strengths.push('Good elective variety allowing student specialization');
  if (health.metrics.prerequisiteScore >= 80) strengths.push('Well-structured prerequisite chain ensuring progressive learning');
  if (health.overallScore >= 80) strengths.push('Overall curriculum health is excellent');
  if (subjects.some((s) => s.domain === 'AI/ML')) strengths.push('Includes emerging AI/ML technologies aligned with industry trends');
  return strengths.length > 0 ? strengths : ['Curriculum is structured with clear learning progression'];
};

const generateWeaknesses = (gapAnalysis, health) => {
  const weaknesses = [];
  const criticalGaps = gapAnalysis?.skillGaps?.filter((g) => g.priority === 'critical') || [];
  if (criticalGaps.length > 0) weaknesses.push(`${criticalGaps.length} critical skill gap(s) identified: ${criticalGaps.map((g) => g.skillName).slice(0, 3).join(', ')}`);
  const criticalOverlaps = gapAnalysis?.subjectOverlaps?.filter((o) => o.severity === 'critical') || [];
  if (criticalOverlaps.length > 0) weaknesses.push(`High content overlap detected between ${criticalOverlaps.map((o) => `${o.subject1} & ${o.subject2}`).slice(0, 2).join('; ')}`);
  if (health.metrics.overlapScore < 70) weaknesses.push('Subject content duplication reduces learning efficiency');
  return weaknesses.length > 0 ? weaknesses : ['Minor skill gaps require attention in next curriculum revision'];
};

module.exports = {
  detectSubjectOverlaps,
  detectMissingSkills,
  analyzeIndustryAlignment,
  calculateCurriculumHealth,
  analyzeGaps,
  generateCurriculumReport,
};
