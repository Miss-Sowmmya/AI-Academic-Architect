'use strict';

/**
 * RecommendationEngine
 * Generates subject, faculty, curriculum, and skill gap recommendations.
 */

// ─── Subject Recommendations ─────────────────────────────────────────────────

const recommendSubjects = (subjects, gapAnalysis, graduateProfile) => {
  const recommendations = [];

  // Critical gap subjects
  const criticalGaps = (gapAnalysis?.skillGaps || []).filter((g) => g.priority === 'critical');
  for (const gap of criticalGaps) {
    recommendations.push({
      type: 'add_subject',
      priority: 'critical',
      title: `Add "${gap.skillName}" as a core subject`,
      description: `"${gap.skillName}" is missing from the curriculum and has ${gap.industryDemandPercent}% industry demand. It is currently found in ${gap.industryDemandPercent}% of relevant job descriptions.`,
      proposedSubject: {
        name: gap.skillName,
        targetSemester: gap.targetSemester || 5,
        suggestedCredits: gap.creditImpact || 3,
        type: 'core',
        domain: inferDomain(gap.skillName, gap.category),
      },
      expectedImpact: `+${Math.round(gap.industryDemandPercent / 10)}% industry alignment score`,
      effort: gap.creditImpact > 2 ? 'high' : 'medium',
      source: 'Skill Gap Analysis',
    });
  }

  // Overlap-based merge recommendations
  const criticalOverlaps = (gapAnalysis?.subjectOverlaps || []).filter((o) => o.severity === 'critical');
  for (const overlap of criticalOverlaps) {
    recommendations.push({
      type: 'merge_subjects',
      priority: 'high',
      title: `Merge "${overlap.subject1}" and "${overlap.subject2}"`,
      description: `These two subjects have ${overlap.overlapPercent}% content overlap in topics: ${overlap.overlappingTopics?.slice(0, 3).join(', ')}. Merging reduces redundancy and frees credit hours for gap coverage.`,
      affectedSubjects: [overlap.subject1, overlap.subject2],
      expectedImpact: 'Reduces content redundancy, frees 2-3 credits for gap subjects',
      effort: 'medium',
      source: 'Overlap Detection Engine',
    });
  }

  // Elective diversity
  const electiveCount = subjects.filter((s) => s.type === 'elective').length;
  if (electiveCount < 3) {
    recommendations.push({
      type: 'add_electives',
      priority: 'medium',
      title: 'Add more elective subjects',
      description: `Current curriculum has only ${electiveCount} elective(s). Industry standards recommend at least 3-5 electives to allow student specialization.`,
      expectedImpact: 'Improved student engagement and specialization pathways',
      effort: 'low',
      source: 'Curriculum Standards Engine',
    });
  }

  // Lab component check
  const labCount = subjects.filter((s) => s.type === 'lab').length;
  const theoryCount = subjects.filter((s) => s.category === 'theory').length;
  if (theoryCount > 0 && labCount / theoryCount < 0.3) {
    recommendations.push({
      type: 'add_labs',
      priority: 'high',
      title: 'Increase practical lab coverage',
      description: `Lab-to-theory ratio is ${Math.round((labCount / theoryCount) * 100)}%, below the recommended 30%. Practical components significantly improve employability.`,
      expectedImpact: 'Higher practical skill development and placement readiness',
      effort: 'medium',
      source: 'Curriculum Health Engine',
    });
  }

  return recommendations;
};

const inferDomain = (skillName, category) => {
  const name = skillName.toLowerCase();
  if (['machine learning', 'deep learning', 'ai', 'nlp', 'computer vision', 'llm', 'genai', 'mlops'].some((k) => name.includes(k))) return 'AI/ML';
  if (['docker', 'kubernetes', 'devops', 'ci/cd', 'cloud', 'aws', 'gcp', 'azure'].some((k) => name.includes(k))) return 'Cloud/DevOps';
  if (['python', 'java', 'javascript', 'react', 'node', 'sql'].some((k) => name.includes(k))) return 'Software Engineering';
  if (['security', 'cyber', 'ethical', 'penetration'].some((k) => name.includes(k))) return 'Security';
  if (['statistics', 'mathematics', 'calculus', 'linear algebra'].some((k) => name.includes(k))) return 'Mathematics';
  if (['data', 'analytics', 'visualization', 'power bi', 'tableau'].some((k) => name.includes(k))) return 'Data Science';
  if (category === 'tool') return 'Cloud/DevOps';
  return 'Foundation';
};

// ─── Faculty Recommendations ─────────────────────────────────────────────────

const recommendFacultyActions = (facultyList, subjects) => {
  const recommendations = [];

  const overloaded = facultyList.filter((f) => f.currentWeeklyHours > f.maxWeeklyHours);
  const underutilized = facultyList.filter((f) => f.utilizationPercent < 50 && f.currentWeeklyHours > 0);
  const unassignedSubjects = subjects.filter((s) => !s.facultyAssigned);

  for (const faculty of overloaded) {
    recommendations.push({
      type: 'reduce_load',
      priority: 'critical',
      title: `Reduce load for ${faculty.name}`,
      description: `${faculty.name} (${faculty.designation}) is assigned ${faculty.currentWeeklyHours} hrs/week, exceeding the ${faculty.maxWeeklyHours} hr maximum by ${faculty.currentWeeklyHours - faculty.maxWeeklyHours} hours.`,
      facultyId: faculty._id,
      facultyName: faculty.name,
      currentLoad: faculty.currentWeeklyHours,
      maxLoad: faculty.maxWeeklyHours,
      suggestedAction: 'Transfer one subject to an underutilized faculty member',
      expectedImpact: 'Improved teaching quality and faculty wellbeing',
    });
  }

  if (underutilized.length > 0 && unassignedSubjects.length > 0) {
    recommendations.push({
      type: 'reassign_subjects',
      priority: 'high',
      title: `${unassignedSubjects.length} unassigned subjects need faculty`,
      description: `${unassignedSubjects.map((s) => s.name).slice(0, 4).join(', ')} have no faculty assigned. ${underutilized.length} faculty member(s) have available capacity.`,
      unassignedCount: unassignedSubjects.length,
      availableFaculty: underutilized.map((f) => ({ id: f._id, name: f.name, availableHours: f.maxWeeklyHours - f.currentWeeklyHours })),
      expectedImpact: 'All subjects covered; better resource utilization',
    });
  }

  if (facultyList.length > 0) {
    const avgUtilization = Math.round(facultyList.reduce((sum, f) => sum + f.utilizationPercent, 0) / facultyList.length);
    if (avgUtilization < 65) {
      recommendations.push({
        type: 'staffing_review',
        priority: 'medium',
        title: 'Faculty utilization below optimal',
        description: `Average faculty utilization is ${avgUtilization}%. Consider reviewing faculty count or increasing program student intake.`,
        avgUtilization,
        expectedImpact: 'Better ROI on faculty resources',
      });
    }
  }

  return recommendations;
};

// ─── Curriculum Improvement Recommendations ───────────────────────────────────

const recommendCurriculumImprovements = (curriculumReport, gapAnalysis, subjects) => {
  const recommendations = [];
  const metrics = curriculumReport?.metrics || {};

  if ((metrics.industryAlignmentScore || 0) < 75) {
    recommendations.push({
      type: 'improve_alignment',
      priority: 'critical',
      title: 'Improve industry alignment',
      description: `Industry alignment score is ${metrics.industryAlignmentScore || 0}%, below the 75% benchmark. Curriculum lacks coverage of high-demand skills.`,
      currentScore: metrics.industryAlignmentScore || 0,
      targetScore: 85,
      actions: [
        'Replace low-demand electives with critical industry skills',
        'Invite industry experts for guest lectures and curriculum review',
        'Align syllabus content with current job description analysis',
      ],
    });
  }

  if ((metrics.curriculumHealthScore || 0) < 70) {
    recommendations.push({
      type: 'health_improvement',
      priority: 'high',
      title: 'Curriculum health needs attention',
      description: `Overall curriculum health is ${metrics.curriculumHealthScore || 0}/100. Address skill gaps, subject overlaps, and prerequisite ordering.`,
      currentScore: metrics.curriculumHealthScore || 0,
      targetScore: 80,
      actions: [
        'Resolve all critical subject content overlaps',
        'Add missing critical skills as dedicated subjects or modules',
        'Review and correct prerequisite chain violations',
      ],
    });
  }

  if ((metrics.criticalGapsCount || 0) > 0) {
    recommendations.push({
      type: 'close_critical_gaps',
      priority: 'critical',
      title: `Close ${metrics.criticalGapsCount} critical skill gaps`,
      description: `The curriculum is missing ${metrics.criticalGapsCount} critical industry skills. These represent the highest-risk gaps for graduate employability.`,
      gapCount: metrics.criticalGapsCount,
      topGaps: (gapAnalysis?.skillGaps || []).filter((g) => g.priority === 'critical').slice(0, 5).map((g) => g.skillName),
    });
  }

  const semesterCredits = subjects.reduce((map, s) => {
    map[s.semester] = (map[s.semester] || 0) + (s.credits || 0);
    return map;
  }, {});
  const semValues = Object.values(semesterCredits);
  if (semValues.length > 0) {
    const avg = semValues.reduce((a, b) => a + b, 0) / semValues.length;
    const maxDeviation = Math.max(...semValues.map((v) => Math.abs(v - avg)));
    if (maxDeviation > 6) {
      recommendations.push({
        type: 'balance_semesters',
        priority: 'medium',
        title: 'Uneven credit distribution across semesters',
        description: `Semester credit loads vary by up to ${Math.round(maxDeviation)} credits from the average. This can cause student overload in peak semesters.`,
        semesterBreakdown: semesterCredits,
        expectedImpact: 'Balanced student workload and better academic performance',
      });
    }
  }

  return recommendations;
};

// ─── Skill Gap Recommendations ────────────────────────────────────────────────

const recommendSkillGapActions = (gapAnalysis) => {
  const recs = [];
  const gaps = gapAnalysis?.skillGaps || [];

  const critical = gaps.filter((g) => g.priority === 'critical');
  const high = gaps.filter((g) => g.priority === 'high');
  const medium = gaps.filter((g) => g.priority === 'medium');

  if (critical.length > 0) {
    recs.push({
      type: 'immediate_action',
      priority: 'critical',
      title: `${critical.length} Critical Skill Gaps Require Immediate Action`,
      description: `The following critical skills are missing from the curriculum: ${critical.map((g) => g.skillName).join(', ')}.`,
      skills: critical,
      implementationTimeline: 'Before next academic year',
      actions: critical.map((g) => ({
        skill: g.skillName,
        action: g.recommendedAction,
        semester: g.targetSemester,
        creditImpact: g.creditImpact || 0,
      })),
    });
  }

  if (high.length > 0) {
    recs.push({
      type: 'planned_action',
      priority: 'high',
      title: `${high.length} High-Priority Skill Gaps`,
      description: `Address these skills in the next curriculum revision: ${high.map((g) => g.skillName).join(', ')}.`,
      skills: high,
      implementationTimeline: 'Next curriculum revision cycle',
    });
  }

  if (medium.length > 3) {
    recs.push({
      type: 'elective_coverage',
      priority: 'medium',
      title: `Cover ${medium.length} Medium-Priority Gaps via Electives`,
      description: `These skills can be addressed through elective subjects or workshop modules: ${medium.map((g) => g.skillName).slice(0, 5).join(', ')}.`,
      skills: medium,
      implementationTimeline: 'Within 2 semesters',
    });
  }

  const overlapCount = gapAnalysis?.subjectOverlaps?.length || 0;
  if (overlapCount > 0) {
    recs.push({
      type: 'reduce_overlap',
      priority: 'high',
      title: `Resolve ${overlapCount} Subject Content Overlaps`,
      description: `${overlapCount} subject pair(s) have significant content overlap. Resolving these will free credit hours to cover skill gaps.`,
      overlaps: gapAnalysis.subjectOverlaps.slice(0, 5),
    });
  }

  return recs;
};

// ─── Master Recommendation Aggregator ────────────────────────────────────────

const generateAllRecommendations = ({ subjects, facultyList, gapAnalysis, curriculumReport, graduateProfile }) => {
  const subjectRecs = recommendSubjects(subjects, gapAnalysis, graduateProfile);
  const facultyRecs = recommendFacultyActions(facultyList, subjects);
  const curriculumRecs = recommendCurriculumImprovements(curriculumReport, gapAnalysis, subjects);
  const skillGapRecs = recommendSkillGapActions(gapAnalysis);

  const all = [...subjectRecs, ...facultyRecs, ...curriculumRecs, ...skillGapRecs];

  const critical = all.filter((r) => r.priority === 'critical');
  const high = all.filter((r) => r.priority === 'high');
  const medium = all.filter((r) => r.priority === 'medium');
  const low = all.filter((r) => r.priority === 'low');

  return {
    summary: {
      total: all.length,
      critical: critical.length,
      high: high.length,
      medium: medium.length,
      low: low.length,
      generatedAt: new Date().toISOString(),
    },
    prioritized: { critical, high, medium, low },
    byType: {
      subjects: subjectRecs,
      faculty: facultyRecs,
      curriculum: curriculumRecs,
      skillGaps: skillGapRecs,
    },
    topActions: all.filter((r) => r.priority === 'critical' || r.priority === 'high').slice(0, 5),
  };
};

module.exports = {
  recommendSubjects,
  recommendFacultyActions,
  recommendCurriculumImprovements,
  recommendSkillGapActions,
  generateAllRecommendations,
};
