const mongoose = require('mongoose');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Department = require('../models/Department');
const Program = require('../models/Program');
const Subject = require('../models/Subject');
const Timetable = require('../models/Timetable');
const CurriculumReport = require('../models/CurriculumReport');
const GapAnalysis = require('../models/GapAnalysis');
const Classroom = require('../models/Classroom');
const Laboratory = require('../models/Laboratory');
const {
  aggregateStudentMetrics,
  aggregateFacultyMetrics,
  aggregateCurriculumHealth,
  aggregateResourceMetrics,
  aggregateDepartmentScore,
  aggregateTimetableEfficiency,
} = require('../services/analyticsAggregationService');
const { generateDepartmentAnalytics } = require('../services/academicIntelligenceService');

// @desc    Platform-wide overview
// @route   GET /api/analytics/overview
const getPlatformOverview = async (req, res) => {
  const uid = req.user.id;

  const [programs, departments, totalFaculty, totalStudents, subjects,
         timetables, reports, gapAnalyses, classrooms, labs] = await Promise.all([
    Program.countDocuments({ createdBy: uid }),
    Department.countDocuments({ createdBy: uid }),
    Faculty.countDocuments({ createdBy: uid }),
    Student.countDocuments({ createdBy: uid }),
    Subject.countDocuments({ createdBy: uid, isActive: true }),
    Timetable.countDocuments({ createdBy: uid }),
    CurriculumReport.countDocuments({ createdBy: uid }),
    GapAnalysis.countDocuments({ createdBy: uid }),
    Classroom.countDocuments({ createdBy: uid }),
    Laboratory.countDocuments({ createdBy: uid }),
  ]);

  const activePrograms = await Program.countDocuments({ createdBy: uid, status: 'active' });
  const activeStudents = await Student.countDocuments({ createdBy: uid, status: 'active' });

  const recentPrograms = await Program.find({ createdBy: uid })
    .select('name degree status createdAt').sort({ createdAt: -1 }).limit(5);

  const reportAgg = await CurriculumReport.aggregate([
    { $match: { createdBy: new mongoose.Types.ObjectId(uid) } },
    { $group: { _id: null, avgHealth: { $avg: '$metrics.curriculumHealthScore' }, avgAlignment: { $avg: '$metrics.industryAlignmentScore' } } },
  ]);
  const avgHealth = reportAgg[0]?.avgHealth ? Math.round(reportAgg[0].avgHealth) : 0;
  const avgAlignment = reportAgg[0]?.avgAlignment ? Math.round(reportAgg[0].avgAlignment) : 0;

  res.json({
    success: true,
    data: {
      overview: {
        programs: { total: programs, active: activePrograms },
        departments,
        faculty: totalFaculty,
        students: { total: totalStudents, active: activeStudents },
        subjects, timetables,
        curriculumReports: reports,
        gapAnalyses,
        resources: { classrooms, laboratories: labs },
        avgCurriculumHealth: avgHealth,
        avgIndustryAlignment: avgAlignment,
      },
      recentPrograms,
    },
  });
};

// @desc    Program-level analytics
// @route   GET /api/analytics/program/:programId
const getProgramAnalytics = async (req, res) => {
  const { programId } = req.params;
  const uid = req.user.id;

  const [subjects, report, gapAnalysis, timetables] = await Promise.all([
    Subject.find({ programId, createdBy: uid, isActive: true }),
    CurriculumReport.findOne({ programId, createdBy: uid }).sort({ createdAt: -1 }),
    GapAnalysis.findOne({ programId, createdBy: uid }),
    Timetable.find({ programId, createdBy: uid }),
  ]);

  const totalCredits = subjects.reduce((sum, s) => sum + (s.credits || 0), 0);

  const semesterGroups = subjects.reduce((map, s) => {
    if (!map[s.semester]) map[s.semester] = { semester: s.semester, count: 0, credits: 0 };
    map[s.semester].count++;
    map[s.semester].credits += s.credits || 0;
    return map;
  }, {});

  const domainGroups = subjects.reduce((map, s) => {
    if (!map[s.domain]) map[s.domain] = { domain: s.domain, count: 0, credits: 0 };
    map[s.domain].count++;
    map[s.domain].credits += s.credits || 0;
    return map;
  }, {});

  const timetableEfficiency = aggregateTimetableEfficiency(timetables);

  res.json({
    success: true,
    data: {
      subjects: {
        total: subjects.length,
        totalCredits,
        byType: subjects.reduce((acc, s) => { acc[s.type] = (acc[s.type] || 0) + 1; return acc; }, {}),
        byDomain: Object.values(domainGroups).map((d) => ({ ...d, percent: totalCredits > 0 ? Math.round((d.credits / totalCredits) * 100) : 0 })),
        bySemester: Object.values(semesterGroups).sort((a, b) => a.semester - b.semester),
      },
      curriculumHealth: {
        score: report?.metrics?.curriculumHealthScore || 0,
        industryAlignment: report?.metrics?.industryAlignmentScore || 0,
        timetableEfficiency: timetableEfficiency.avgScore,
        facultyUtilization: report?.metrics?.facultyUtilizationScore || 0,
      },
      gapAnalysis: {
        skillGapsCount: gapAnalysis?.skillGaps?.length || 0,
        criticalGaps: gapAnalysis?.skillGaps?.filter((g) => g.priority === 'critical').length || 0,
        overlapCount: gapAnalysis?.subjectOverlaps?.length || 0,
        scores: gapAnalysis?.scores || {},
      },
      timetables: timetableEfficiency,
    },
  });
};

// @desc    Student analytics
// @route   GET /api/analytics/students
const getStudentAnalytics = async (req, res) => {
  const { programId, departmentId, semester } = req.query;
  const query = { createdBy: req.user.id };
  if (programId) query.programId = programId;
  if (departmentId) query.departmentId = departmentId;
  if (semester) query.currentSemester = parseInt(semester);

  const students = await Student.find(query);
  const metrics = aggregateStudentMetrics(students);
  res.json({ success: true, data: { metrics } });
};

// @desc    Faculty analytics
// @route   GET /api/analytics/faculty
const getFacultyAnalytics = async (req, res) => {
  const { departmentId } = req.query;
  const query = { createdBy: req.user.id };
  if (departmentId) query.departmentId = departmentId;

  const facultyList = await Faculty.find(query);
  const metrics = aggregateFacultyMetrics(facultyList);
  res.json({ success: true, data: { metrics } });
};

// @desc    Department analytics
// @route   GET /api/analytics/department/:departmentId
const getDepartmentAnalytics = async (req, res) => {
  const { departmentId } = req.params;
  const uid = req.user.id;

  const department = await Department.findOne({ _id: departmentId, createdBy: uid });
  if (!department) return res.status(404).json({ success: false, message: 'Department not found.' });

  const programIds = department.programs.map((p) => p.programId);

  const [facultyList, students, programs, curriculumReports, gapAnalyses] = await Promise.all([
    Faculty.find({ departmentId, createdBy: uid }),
    Student.find({ departmentId, createdBy: uid }),
    Program.find({ _id: { $in: programIds } }),
    CurriculumReport.find({ programId: { $in: programIds } }),
    GapAnalysis.find({ programId: { $in: programIds } }),
  ]);

  const analytics = generateDepartmentAnalytics({ department, programs, facultyList, students, curriculumReports, gapAnalyses });

  const studentMetrics = aggregateStudentMetrics(students);
  const facultyMetrics = aggregateFacultyMetrics(facultyList);
  const curriculumMetrics = aggregateCurriculumHealth(curriculumReports);
  const departmentScore = aggregateDepartmentScore({ studentMetrics, facultyMetrics, curriculumMetrics });

  res.json({ success: true, data: { analytics, scores: departmentScore, studentMetrics, facultyMetrics, curriculumMetrics } });
};

// @desc    Resource utilization
// @route   GET /api/analytics/resources
const getResourceUtilization = async (req, res) => {
  const { departmentId } = req.query;
  const query = { createdBy: req.user.id };
  if (departmentId) query.departmentId = departmentId;

  const [classrooms, labs] = await Promise.all([
    Classroom.find(query),
    Laboratory.find(query),
  ]);

  const metrics = aggregateResourceMetrics(classrooms, labs);
  res.json({ success: true, data: { metrics } });
};

// @desc    Timetable efficiency
// @route   GET /api/analytics/timetable-efficiency
const getTimetableEfficiency = async (req, res) => {
  const { programId } = req.query;
  const query = { createdBy: req.user.id };
  if (programId) query.programId = programId;

  const timetables = await Timetable.find(query).populate('programId', 'name degree');
  const efficiency = aggregateTimetableEfficiency(timetables);
  res.json({ success: true, data: { efficiency } });
};

// @desc    Curriculum health trend
// @route   GET /api/analytics/curriculum-health-trend
const getCurriculumHealthTrend = async (req, res) => {
  const { programId } = req.query;
  const query = { createdBy: req.user.id };
  if (programId) query.programId = programId;

  const reports = await CurriculumReport.find(query)
    .select('programId metrics status createdAt')
    .populate('programId', 'name degree')
    .sort({ createdAt: 1 })
    .limit(50);

  const trend = reports.map((r) => ({
    date: r.createdAt,
    program: r.programId?.name,
    healthScore: r.metrics?.curriculumHealthScore || 0,
    industryAlignment: r.metrics?.industryAlignmentScore || 0,
    status: r.status,
  }));

  const curriculumMetrics = aggregateCurriculumHealth(reports);
  res.json({ success: true, data: { trend, summary: curriculumMetrics } });
};

module.exports = {
  getPlatformOverview, getProgramAnalytics, getStudentAnalytics, getFacultyAnalytics,
  getDepartmentAnalytics, getResourceUtilization, getTimetableEfficiency, getCurriculumHealthTrend,
};
