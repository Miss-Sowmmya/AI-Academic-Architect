'use strict';

/**
 * AnalyticsAggregationService
 * Computes platform-wide metrics: student, faculty, department, curriculum health.
 */

// ─── Student Analytics ────────────────────────────────────────────────────────

const aggregateStudentMetrics = (students) => {
  const total = students.length;
  if (total === 0) return emptyStudentMetrics();

  const active = students.filter((s) => s.status === 'active');
  const graduated = students.filter((s) => s.status === 'graduated');

  const cgpaValues = students.filter((s) => s.cgpa > 0).map((s) => s.cgpa);
  const avgCGPA = cgpaValues.length > 0
    ? Math.round((cgpaValues.reduce((a, b) => a + b, 0) / cgpaValues.length) * 100) / 100
    : 0;

  const cgpaBands = cgpaValues.reduce((bands, cgpa) => {
    if (cgpa >= 9) bands.outstanding++;
    else if (cgpa >= 8) bands.excellent++;
    else if (cgpa >= 7) bands.good++;
    else if (cgpa >= 6) bands.satisfactory++;
    else if (cgpa >= 5) bands.belowAverage++;
    else bands.atRisk++;
    return bands;
  }, { outstanding: 0, excellent: 0, good: 0, satisfactory: 0, belowAverage: 0, atRisk: 0 });

  const withBacklogs = students.filter((s) => (s.activeBacklogs || 0) > 0).length;
  const totalBacklogs = students.reduce((sum, s) => sum + (s.activeBacklogs || 0), 0);

  const semesterDist = active.reduce((map, s) => {
    map[s.currentSemester] = (map[s.currentSemester] || 0) + 1;
    return map;
  }, {});

  const batchDist = students.reduce((map, s) => {
    map[s.batchYear] = (map[s.batchYear] || 0) + 1;
    return map;
  }, {});

  const genderDist = students.reduce((map, s) => {
    if (s.gender) map[s.gender] = (map[s.gender] || 0) + 1;
    return map;
  }, {});

  const atRiskCount = cgpaBands.atRisk + cgpaBands.belowAverage;
  const riskPercent = total > 0 ? Math.round((atRiskCount / total) * 100) : 0;

  const completionRates = students
    .filter((s) => s.totalCreditsRequired > 0)
    .map((s) => Math.round((s.totalCreditsEarned / s.totalCreditsRequired) * 100));
  const avgCompletionRate = completionRates.length > 0
    ? Math.round(completionRates.reduce((a, b) => a + b, 0) / completionRates.length)
    : 0;

  return {
    totals: { total, active: active.length, graduated: graduated.length, withBacklogs },
    performance: { avgCGPA, totalBacklogs, avgCompletionRate, atRiskCount, riskPercent },
    cgpaBands,
    distributions: {
      semester: Object.entries(semesterDist).map(([s, c]) => ({ semester: parseInt(s), count: c })).sort((a, b) => a.semester - b.semester),
      batch: Object.entries(batchDist).map(([y, c]) => ({ year: parseInt(y), count: c })).sort((a, b) => a.year - b.year),
      gender: Object.entries(genderDist).map(([g, c]) => ({ gender: g, count: c })),
    },
  };
};

const emptyStudentMetrics = () => ({
  totals: { total: 0, active: 0, graduated: 0, withBacklogs: 0 },
  performance: { avgCGPA: 0, totalBacklogs: 0, avgCompletionRate: 0, atRiskCount: 0, riskPercent: 0 },
  cgpaBands: { outstanding: 0, excellent: 0, good: 0, satisfactory: 0, belowAverage: 0, atRisk: 0 },
  distributions: { semester: [], batch: [], gender: [] },
});

// ─── Faculty Analytics ────────────────────────────────────────────────────────

const aggregateFacultyMetrics = (facultyList) => {
  const total = facultyList.length;
  if (total === 0) return emptyFacultyMetrics();

  const active = facultyList.filter((f) => f.status === 'active');
  const overloaded = active.filter((f) => f.currentWeeklyHours > f.maxWeeklyHours);
  const underutilized = active.filter((f) => f.utilizationPercent < 50 && f.currentWeeklyHours > 0);
  const optimal = active.filter((f) => f.utilizationPercent >= 50 && f.currentWeeklyHours <= f.maxWeeklyHours);

  const avgUtilization = active.length > 0
    ? Math.round(active.reduce((sum, f) => sum + (f.utilizationPercent || 0), 0) / active.length)
    : 0;

  const totalCapacityHours = active.reduce((sum, f) => sum + (f.maxWeeklyHours || 18), 0);
  const totalAssignedHours = active.reduce((sum, f) => sum + (f.currentWeeklyHours || 0), 0);

  const avgExperience = active.length > 0
    ? Math.round(active.reduce((sum, f) => sum + (f.experienceYears?.teaching || 0), 0) / active.length)
    : 0;

  const designationDist = facultyList.reduce((map, f) => {
    map[f.designation] = (map[f.designation] || 0) + 1;
    return map;
  }, {});

  const specializationDist = {};
  for (const f of facultyList) {
    for (const spec of f.specialization || []) {
      specializationDist[spec] = (specializationDist[spec] || 0) + 1;
    }
  }

  const workloadScore = total > 0
    ? Math.max(0, 100 - overloaded.length * 10 - underutilized.length * 5)
    : 0;

  return {
    totals: { total, active: active.length, overloaded: overloaded.length, underutilized: underutilized.length, optimal: optimal.length },
    capacity: { totalCapacityHours, totalAssignedHours, avgUtilization, workloadScore, capacityUsagePercent: totalCapacityHours > 0 ? Math.round((totalAssignedHours / totalCapacityHours) * 100) : 0 },
    experience: { avgTeachingYears: avgExperience },
    distributions: {
      designation: Object.entries(designationDist).map(([d, c]) => ({ designation: d, count: c })),
      specialization: Object.entries(specializationDist)
        .map(([s, c]) => ({ specialization: s, count: c }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 15),
    },
    overloadedList: overloaded.map((f) => ({ id: f._id, name: f.name, designation: f.designation, currentHours: f.currentWeeklyHours, maxHours: f.maxWeeklyHours })),
    underutilizedList: underutilized.map((f) => ({ id: f._id, name: f.name, designation: f.designation, currentHours: f.currentWeeklyHours, maxHours: f.maxWeeklyHours, utilizationPercent: f.utilizationPercent })),
  };
};

const emptyFacultyMetrics = () => ({
  totals: { total: 0, active: 0, overloaded: 0, underutilized: 0, optimal: 0 },
  capacity: { totalCapacityHours: 0, totalAssignedHours: 0, avgUtilization: 0, workloadScore: 0, capacityUsagePercent: 0 },
  experience: { avgTeachingYears: 0 },
  distributions: { designation: [], specialization: [] },
  overloadedList: [],
  underutilizedList: [],
});

// ─── Curriculum Health Metrics ────────────────────────────────────────────────

const aggregateCurriculumHealth = (reports) => {
  if (!reports || reports.length === 0) return emptyCurriculumMetrics();

  const scores = reports.map((r) => r.metrics?.curriculumHealthScore || 0).filter((s) => s > 0);
  const alignmentScores = reports.map((r) => r.metrics?.industryAlignmentScore || 0).filter((s) => s > 0);
  const gapCounts = reports.map((r) => r.metrics?.skillGapsCount || 0);
  const criticalGapCounts = reports.map((r) => r.metrics?.criticalGapsCount || 0);

  const avg = (arr) => arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;

  const statusDist = reports.reduce((map, r) => {
    map[r.status] = (map[r.status] || 0) + 1;
    return map;
  }, {});

  return {
    summary: {
      totalReports: reports.length,
      avgHealthScore: avg(scores),
      avgIndustryAlignment: avg(alignmentScores),
      totalSkillGaps: gapCounts.reduce((a, b) => a + b, 0),
      totalCriticalGaps: criticalGapCounts.reduce((a, b) => a + b, 0),
    },
    statusDistribution: Object.entries(statusDist).map(([s, c]) => ({ status: s, count: c })),
    healthTrend: reports.slice(-10).map((r) => ({
      date: r.createdAt,
      programId: r.programId,
      healthScore: r.metrics?.curriculumHealthScore || 0,
      industryAlignment: r.metrics?.industryAlignmentScore || 0,
    })),
  };
};

const emptyCurriculumMetrics = () => ({
  summary: { totalReports: 0, avgHealthScore: 0, avgIndustryAlignment: 0, totalSkillGaps: 0, totalCriticalGaps: 0 },
  statusDistribution: [],
  healthTrend: [],
});

// ─── Resource Utilization Metrics ────────────────────────────────────────────

const aggregateResourceMetrics = (classrooms, laboratories) => {
  const classroomMetrics = {
    total: classrooms.length,
    operational: classrooms.filter((c) => c.status === 'available').length,
    underMaintenance: classrooms.filter((c) => c.status === 'maintenance').length,
    totalCapacity: classrooms.reduce((sum, c) => sum + (c.capacity || 0), 0),
    avgCapacity: classrooms.length > 0 ? Math.round(classrooms.reduce((sum, c) => sum + (c.capacity || 0), 0) / classrooms.length) : 0,
    avgUtilization: classrooms.length > 0 ? Math.round(classrooms.reduce((sum, c) => sum + (c.utilizationPercent || 0), 0) / classrooms.length) : 0,
    byType: classrooms.reduce((map, c) => { map[c.type] = (map[c.type] || 0) + 1; return map; }, {}),
    smartClassrooms: classrooms.filter((c) => c.facilities?.smartBoard || c.type === 'smart_classroom').length,
  };

  const labMetrics = {
    total: laboratories.length,
    operational: laboratories.filter((l) => l.status === 'operational').length,
    underMaintenance: laboratories.filter((l) => l.status === 'under_maintenance').length,
    totalCapacity: laboratories.reduce((sum, l) => sum + (l.capacity || 0), 0),
    avgCapacity: laboratories.length > 0 ? Math.round(laboratories.reduce((sum, l) => sum + (l.capacity || 0), 0) / laboratories.length) : 0,
    avgUtilization: laboratories.length > 0 ? Math.round(laboratories.reduce((sum, l) => sum + (l.utilizationPercent || 0), 0) / laboratories.length) : 0,
    byType: laboratories.reduce((map, l) => { map[l.type] = (map[l.type] || 0) + 1; return map; }, {}),
    totalSystems: laboratories.reduce((sum, l) => sum + (l.systemsCount || 0), 0),
  };

  const overallUtilization = [
    ...(classrooms.map((c) => c.utilizationPercent || 0)),
    ...(laboratories.map((l) => l.utilizationPercent || 0)),
  ];
  const avgOverallUtilization = overallUtilization.length > 0
    ? Math.round(overallUtilization.reduce((a, b) => a + b, 0) / overallUtilization.length)
    : 0;

  return {
    classrooms: classroomMetrics,
    laboratories: labMetrics,
    overall: {
      totalResources: classrooms.length + laboratories.length,
      avgUtilization: avgOverallUtilization,
      utilizationGrade: avgOverallUtilization >= 80 ? 'Excellent' : avgOverallUtilization >= 60 ? 'Good' : avgOverallUtilization >= 40 ? 'Fair' : 'Poor',
    },
  };
};

// ─── Department Health Score ──────────────────────────────────────────────────

const aggregateDepartmentScore = ({ studentMetrics, facultyMetrics, curriculumMetrics }) => {
  const studentScore = Math.min(100, Math.round(
    ((studentMetrics.performance?.avgCGPA || 0) / 10) * 100 * 0.4 +
    (100 - (studentMetrics.performance?.riskPercent || 0)) * 0.6
  ));

  const facultyScore = facultyMetrics.capacity?.workloadScore || 70;
  const curriculumScore = curriculumMetrics.summary?.avgHealthScore || 70;

  const departmentHealthScore = Math.round(
    studentScore * 0.3 +
    facultyScore * 0.35 +
    curriculumScore * 0.35
  );

  return {
    departmentHealthScore,
    grade: scoreToGrade(departmentHealthScore),
    breakdown: {
      studentScore,
      facultyScore,
      curriculumScore,
    },
  };
};

const scoreToGrade = (score) => {
  if (score >= 90) return 'A+';
  if (score >= 80) return 'A';
  if (score >= 70) return 'B+';
  if (score >= 60) return 'B';
  if (score >= 50) return 'C';
  return 'D';
};

// ─── Timetable Efficiency ─────────────────────────────────────────────────────

const aggregateTimetableEfficiency = (timetables) => {
  if (!timetables || timetables.length === 0) {
    return { total: 0, avgScore: 0, published: 0, totalConflicts: 0 };
  }

  const scores = timetables.map((t) => t.optimizationScore || 0);
  const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  const published = timetables.filter((t) => t.status === 'published').length;
  const totalConflicts = timetables.reduce((sum, t) => sum + (t.conflicts?.filter((c) => !c.resolved).length || 0), 0);

  const semesterBreakdown = timetables.map((t) => ({
    semester: t.semester,
    section: t.section,
    status: t.status,
    score: t.optimizationScore || 0,
    unresolvedConflicts: t.conflicts?.filter((c) => !c.resolved).length || 0,
  }));

  return {
    total: timetables.length,
    published,
    avgScore,
    totalConflicts,
    grade: avgScore >= 90 ? 'Excellent' : avgScore >= 75 ? 'Good' : avgScore >= 60 ? 'Fair' : 'Needs Improvement',
    semesterBreakdown,
  };
};

module.exports = {
  aggregateStudentMetrics,
  aggregateFacultyMetrics,
  aggregateCurriculumHealth,
  aggregateResourceMetrics,
  aggregateDepartmentScore,
  aggregateTimetableEfficiency,
};
