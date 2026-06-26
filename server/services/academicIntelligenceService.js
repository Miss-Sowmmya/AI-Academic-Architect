'use strict';

/**
 * AcademicIntelligenceService
 * Generates analytics for students, faculty, and departments.
 */

// ─── Student Analytics ────────────────────────────────────────────────────────

/**
 * Analyse a student's skill gaps against program requirements
 */
const analyseStudentSkillGaps = (student, programRequiredSkills = []) => {
  const studentSkillNames = (student.skillProfile || []).map((s) =>
    s.skillName.toLowerCase()
  );

  const gaps = [];
  const covered = [];

  for (const required of programRequiredSkills) {
    const isPresent = studentSkillNames.includes(required.name.toLowerCase());
    if (isPresent) {
      const skill = student.skillProfile.find(
        (s) => s.skillName.toLowerCase() === required.name.toLowerCase()
      );
      covered.push({
        skillName: required.name,
        category: required.category,
        currentLevel: skill?.proficiencyLevel || 'beginner',
        requiredLevel: required.proficiencyLevel || 'intermediate',
        isMet: isLevelSufficient(skill?.proficiencyLevel, required.proficiencyLevel),
      });
    } else {
      gaps.push({
        skillName: required.name,
        category: required.category,
        priority: required.isCritical ? 'critical' : 'medium',
        requiredLevel: required.proficiencyLevel || 'intermediate',
        recommendation: `Acquire ${required.name} through coursework, self-study, or certification.`,
        industryDemand: required.industryDemand || 0,
      });
    }
  }

  const gapScore = programRequiredSkills.length > 0
    ? Math.round((covered.filter((c) => c.isMet).length / programRequiredSkills.length) * 100)
    : 100;

  return {
    studentId: student._id,
    studentName: student.name,
    registerNumber: student.registerNumber,
    totalRequired: programRequiredSkills.length,
    covered: covered.length,
    fullyMet: covered.filter((c) => c.isMet).length,
    gaps: gaps.length,
    criticalGaps: gaps.filter((g) => g.priority === 'critical').length,
    gapScore,
    skillGaps: gaps,
    coveredSkills: covered,
    recommendations: generateStudentRecommendations(gaps, student),
  };
};

const isLevelSufficient = (current, required) => {
  const levels = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 };
  return (levels[current] || 0) >= (levels[required] || 2);
};

const generateStudentRecommendations = (gaps, student) => {
  const recs = [];
  const criticalGaps = gaps.filter((g) => g.priority === 'critical');

  if (criticalGaps.length > 0) {
    recs.push({
      priority: 'critical',
      action: `Immediately address ${criticalGaps.length} critical skill gaps: ${criticalGaps.map((g) => g.skillName).join(', ')}.`,
      type: 'skill_acquisition',
    });
  }

  if (student.cgpa < 6.5) {
    recs.push({
      priority: 'high',
      action: 'CGPA is below threshold (6.5). Focus on core subject performance to improve academic standing.',
      type: 'academic_improvement',
    });
  }

  if (student.activeBacklogs > 0) {
    recs.push({
      priority: 'critical',
      action: `Clear ${student.activeBacklogs} active backlog(s) in the next available examination cycle.`,
      type: 'backlog_clearance',
    });
  }

  if ((student.completionPercent || 0) < 70 && student.currentSemester >= 6) {
    recs.push({
      priority: 'high',
      action: 'Credit completion rate is below expected progression. Consult academic advisor.',
      type: 'credit_planning',
    });
  }

  return recs;
};

/**
 * Generate learning progress report for a student
 */
const generateLearningProgressReport = (student) => {
  const semesterPerformance = (student.sgpa || []).map((s) => ({
    semester: s.semester,
    gpa: s.gpa,
    credits: s.credits,
    creditsEarned: s.creditsEarned,
    trend: null,
  }));

  // Calculate trend
  for (let i = 1; i < semesterPerformance.length; i++) {
    const diff = semesterPerformance[i].gpa - semesterPerformance[i - 1].gpa;
    semesterPerformance[i].trend = diff > 0 ? 'improving' : diff < 0 ? 'declining' : 'stable';
  }

  const trend = semesterPerformance.length >= 2
    ? semesterPerformance[semesterPerformance.length - 1].trend || 'stable'
    : 'insufficient_data';

  const completionRate = student.totalCreditsRequired > 0
    ? Math.round((student.totalCreditsEarned / student.totalCreditsRequired) * 100)
    : 0;

  return {
    studentId: student._id,
    cgpa: student.cgpa || 0,
    currentSemester: student.currentSemester,
    totalCreditsEarned: student.totalCreditsEarned || 0,
    totalCreditsRequired: student.totalCreditsRequired || 0,
    completionRate,
    backlogs: student.backlogs || 0,
    activeBacklogs: student.activeBacklogs || 0,
    semesterPerformance,
    overallTrend: trend,
    performanceTier: getPerformanceTier(student.cgpa),
    riskLevel: assessRiskLevel(student),
  };
};

const getPerformanceTier = (cgpa) => {
  if (cgpa >= 9) return 'outstanding';
  if (cgpa >= 8) return 'excellent';
  if (cgpa >= 7) return 'good';
  if (cgpa >= 6) return 'satisfactory';
  if (cgpa >= 5) return 'below_average';
  return 'at_risk';
};

const assessRiskLevel = (student) => {
  let riskScore = 0;
  if (student.cgpa < 5) riskScore += 30;
  else if (student.cgpa < 6.5) riskScore += 15;
  if (student.activeBacklogs > 2) riskScore += 25;
  else if (student.activeBacklogs > 0) riskScore += 10;
  if ((student.completionPercent || 0) < 60) riskScore += 20;
  if (student.currentSemester >= 7 && student.cgpa < 6) riskScore += 15;
  if (riskScore >= 40) return 'high';
  if (riskScore >= 20) return 'medium';
  return 'low';
};

// ─── Faculty Analytics ────────────────────────────────────────────────────────

/**
 * Analyse faculty workload distribution
 */
const analyseFacultyWorkload = (facultyList) => {
  const totalFaculty = facultyList.length;
  const overloaded = facultyList.filter((f) => f.currentWeeklyHours > f.maxWeeklyHours);
  const underutilized = facultyList.filter((f) => f.utilizationPercent < 50 && f.currentWeeklyHours > 0);
  const optimal = facultyList.filter(
    (f) => f.utilizationPercent >= 50 && f.currentWeeklyHours <= f.maxWeeklyHours
  );

  const avgUtilization = totalFaculty > 0
    ? Math.round(facultyList.reduce((sum, f) => sum + (f.utilizationPercent || 0), 0) / totalFaculty)
    : 0;

  const totalHoursAssigned = facultyList.reduce((sum, f) => sum + (f.currentWeeklyHours || 0), 0);
  const totalHoursCapacity = facultyList.reduce((sum, f) => sum + (f.maxWeeklyHours || 18), 0);

  const domainCoverage = {};
  for (const faculty of facultyList) {
    for (const spec of faculty.specialization || []) {
      domainCoverage[spec] = (domainCoverage[spec] || 0) + 1;
    }
  }

  const workloadScore = Math.max(
    0,
    100 - overloaded.length * 10 - underutilized.length * 5
  );

  return {
    summary: {
      totalFaculty,
      overloadedCount: overloaded.length,
      underutilizedCount: underutilized.length,
      optimalCount: optimal.length,
      avgUtilizationPercent: avgUtilization,
      totalHoursAssigned,
      totalHoursCapacity,
      capacityUsagePercent: totalHoursCapacity > 0
        ? Math.round((totalHoursAssigned / totalHoursCapacity) * 100)
        : 0,
      workloadScore,
    },
    overloaded: overloaded.map((f) => ({
      id: f._id,
      name: f.name,
      designation: f.designation,
      currentHours: f.currentWeeklyHours,
      maxHours: f.maxWeeklyHours,
      overloadBy: f.currentWeeklyHours - f.maxWeeklyHours,
      utilizationPercent: f.utilizationPercent,
    })),
    underutilized: underutilized.map((f) => ({
      id: f._id,
      name: f.name,
      designation: f.designation,
      currentHours: f.currentWeeklyHours,
      maxHours: f.maxWeeklyHours,
      unusedCapacity: f.maxWeeklyHours - f.currentWeeklyHours,
      utilizationPercent: f.utilizationPercent,
    })),
    domainCoverage,
    recommendations: generateFacultyRecommendations(overloaded, underutilized, avgUtilization),
  };
};

const generateFacultyRecommendations = (overloaded, underutilized, avgUtilization) => {
  const recs = [];
  if (overloaded.length > 0) {
    recs.push({
      priority: 'critical',
      action: `Redistribute load from ${overloaded.length} overloaded faculty member(s): ${overloaded.map((f) => f.name).join(', ')}.`,
      type: 'load_redistribution',
    });
  }
  if (underutilized.length > 0) {
    recs.push({
      priority: 'medium',
      action: `Assign additional subjects to ${underutilized.length} underutilized faculty member(s) to optimize departmental efficiency.`,
      type: 'capacity_optimization',
    });
  }
  if (avgUtilization < 60) {
    recs.push({
      priority: 'low',
      action: 'Overall faculty utilization is below 60%. Consider reviewing faculty-to-student ratio.',
      type: 'staffing_review',
    });
  }
  return recs;
};

// ─── Department Analytics ─────────────────────────────────────────────────────

/**
 * Generate department-level analytics
 */
const generateDepartmentAnalytics = ({
  department,
  programs = [],
  facultyList = [],
  students = [],
  curriculumReports = [],
  gapAnalyses = [],
}) => {
  // Faculty metrics
  const facultyWorkload = analyseFacultyWorkload(facultyList);

  // Curriculum health
  const avgCurriculumHealth = curriculumReports.length > 0
    ? Math.round(curriculumReports.reduce((sum, r) => sum + (r.metrics?.curriculumHealthScore || 0), 0) / curriculumReports.length)
    : 0;

  const avgIndustryAlignment = curriculumReports.length > 0
    ? Math.round(curriculumReports.reduce((sum, r) => sum + (r.metrics?.industryAlignmentScore || 0), 0) / curriculumReports.length)
    : 0;

  // Student performance
  const activeStudents = students.filter((s) => s.status === 'active');
  const avgCGPA = activeStudents.length > 0
    ? Math.round((activeStudents.reduce((sum, s) => sum + (s.cgpa || 0), 0) / activeStudents.length) * 100) / 100
    : 0;

  const atRiskStudents = activeStudents.filter((s) => assessRiskLevel(s) === 'high');
  const studentPerformanceIndex = avgCGPA;

  // Gap analysis summary
  const criticalGaps = gapAnalyses.reduce((sum, g) => sum + (g.scores?.criticalGapsCount || 0), 0);
  const avgGapScore = gapAnalyses.length > 0
    ? Math.round(gapAnalyses.reduce((sum, g) => sum + (g.scores?.overallScore || 0), 0) / gapAnalyses.length)
    : 0;

  // Department health score
  const departmentHealthScore = Math.round(
    avgCurriculumHealth * 0.3 +
    avgIndustryAlignment * 0.25 +
    (studentPerformanceIndex / 10) * 100 * 0.25 +
    facultyWorkload.summary.workloadScore * 0.2
  );

  return {
    departmentId: department._id,
    departmentName: department.name,
    shortName: department.shortName,
    generatedAt: new Date().toISOString(),
    overview: {
      programCount: programs.length,
      activePrograms: programs.filter((p) => p.status === 'active').length,
      facultyCount: facultyList.length,
      studentCount: students.length,
      activeStudents: activeStudents.length,
      atRiskStudents: atRiskStudents.length,
    },
    curriculumHealth: {
      averageHealthScore: avgCurriculumHealth,
      averageIndustryAlignment: avgIndustryAlignment,
      criticalGapsCount: criticalGaps,
      averageGapScore: avgGapScore,
      programBreakdown: curriculumReports.map((r) => ({
        programId: r.programId,
        healthScore: r.metrics?.curriculumHealthScore,
        industryAlignment: r.metrics?.industryAlignmentScore,
        gapCount: r.metrics?.skillGapsCount,
      })),
    },
    facultyAnalytics: facultyWorkload,
    studentAnalytics: {
      averageCGPA: avgCGPA,
      performanceIndex: studentPerformanceIndex,
      atRiskCount: atRiskStudents.length,
      atRiskPercent: activeStudents.length > 0
        ? Math.round((atRiskStudents.length / activeStudents.length) * 100)
        : 0,
      semesterDistribution: getSemesterDistribution(activeStudents),
    },
    departmentHealthScore,
    healthGrade: getGrade(departmentHealthScore),
    keyInsights: generateDepartmentInsights({
      avgCurriculumHealth,
      avgIndustryAlignment,
      facultyWorkload,
      atRiskStudents,
      criticalGaps,
      departmentHealthScore,
    }),
  };
};

const getSemesterDistribution = (students) => {
  const dist = {};
  for (const s of students) {
    dist[s.currentSemester] = (dist[s.currentSemester] || 0) + 1;
  }
  return Object.entries(dist).map(([semester, count]) => ({
    semester: parseInt(semester),
    count,
  })).sort((a, b) => a.semester - b.semester);
};

const getGrade = (score) => {
  if (score >= 90) return 'A+';
  if (score >= 80) return 'A';
  if (score >= 70) return 'B+';
  if (score >= 60) return 'B';
  if (score >= 50) return 'C';
  return 'D';
};

const generateDepartmentInsights = ({
  avgCurriculumHealth,
  avgIndustryAlignment,
  facultyWorkload,
  atRiskStudents,
  criticalGaps,
  departmentHealthScore,
}) => {
  const insights = [];

  if (departmentHealthScore >= 80) {
    insights.push({ type: 'success', message: `Department health is ${departmentHealthScore}/100 — performing at an excellent standard.` });
  } else if (departmentHealthScore < 60) {
    insights.push({ type: 'critical', message: `Department health score (${departmentHealthScore}/100) is below acceptable threshold. Immediate intervention required.` });
  }

  if (avgIndustryAlignment < 70) {
    insights.push({ type: 'warning', message: `Industry alignment (${avgIndustryAlignment}%) is below the 70% benchmark. Curriculum review recommended.` });
  }

  if (facultyWorkload.summary.overloadedCount > 0) {
    insights.push({ type: 'warning', message: `${facultyWorkload.summary.overloadedCount} faculty member(s) are overloaded. Load redistribution required.` });
  }

  if (atRiskStudents.length > 0) {
    insights.push({ type: 'critical', message: `${atRiskStudents.length} student(s) identified as high-risk. Immediate academic counselling recommended.` });
  }

  if (criticalGaps > 3) {
    insights.push({ type: 'warning', message: `${criticalGaps} critical skill gaps detected across programs. Curriculum update is overdue.` });
  }

  return insights;
};

module.exports = {
  analyseStudentSkillGaps,
  generateLearningProgressReport,
  analyseFacultyWorkload,
  generateDepartmentAnalytics,
  getPerformanceTier,
  assessRiskLevel,
};
