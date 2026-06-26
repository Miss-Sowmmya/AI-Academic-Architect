'use strict';

const Department = require('../models/Department');
const Faculty = require('../models/Faculty');
const Student = require('../models/Student');
const Program = require('../models/Program');
const CurriculumReport = require('../models/CurriculumReport');
const GapAnalysis = require('../models/GapAnalysis');
const { generateDepartmentAnalytics } = require('./academicIntelligenceService');

const createDepartment = async (data, createdBy) => {
  return Department.create({ ...data, createdBy });
};

const getDepartments = async ({ institution, status, page = 1, limit = 20, createdBy }) => {
  const query = { createdBy };
  if (institution) query.institution = institution;
  if (status) query.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Department.countDocuments(query);
  const departments = await Department.find(query)
    .sort({ name: 1 })
    .skip(skip)
    .limit(parseInt(limit));

  return {
    departments,
    pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) },
  };
};

const getDepartmentById = async (departmentId, createdBy) => {
  return Department.findOne({ _id: departmentId, createdBy })
    .populate('hodId', 'name designation email')
    .populate('programs.programId', 'name degree status')
    .populate('facultyIds', 'name designation specialization currentWeeklyHours utilizationPercent status');
};

const updateDepartment = async (departmentId, data, createdBy) => {
  return Department.findOneAndUpdate({ _id: departmentId, createdBy }, data, {
    new: true,
    runValidators: true,
  });
};

/**
 * Sync department's faculty/student counts from DB
 */
const syncDepartmentCounts = async (departmentId, createdBy) => {
  const dept = await Department.findOne({ _id: departmentId, createdBy });
  if (!dept) return null;

  const [facultyCount, studentTotal, activeStudents] = await Promise.all([
    Faculty.countDocuments({ departmentId, createdBy }),
    Student.countDocuments({ departmentId, createdBy }),
    Student.countDocuments({ departmentId, createdBy, status: 'active' }),
  ]);

  // Count by designation
  const designationCounts = await Faculty.aggregate([
    { $match: { departmentId: dept._id } },
    { $group: { _id: '$designation', count: { $sum: 1 } } },
  ]);

  const designationMap = {};
  for (const d of designationCounts) {
    designationMap[d._id] = d.count;
  }

  dept.facultyCount = {
    total: facultyCount,
    professors: designationMap['Professor'] || 0,
    associateProfessors: designationMap['Associate Professor'] || 0,
    assistantProfessors: designationMap['Assistant Professor'] || 0,
    lecturers: (designationMap['Lecturer'] || 0) + (designationMap['Senior Lecturer'] || 0),
    visiting: (designationMap['Visiting Faculty'] || 0) + (designationMap['Adjunct Faculty'] || 0),
  };

  dept.studentCount.total = studentTotal;
  dept.studentCount.active = activeStudents;

  await dept.save();
  return dept;
};

/**
 * Add a program to department
 */
const addProgram = async (departmentId, programId, createdBy) => {
  const program = await Program.findById(programId);
  if (!program) return null;

  return Department.findOneAndUpdate(
    { _id: departmentId, createdBy, 'programs.programId': { $ne: programId } },
    {
      $push: {
        programs: {
          programId,
          programName: program.name,
          degree: program.degree,
          isActive: program.status === 'active',
        },
      },
    },
    { new: true }
  );
};

/**
 * Add a faculty to department's faculty list
 */
const addFacultyToDepartment = async (departmentId, facultyId, createdBy) => {
  return Department.findOneAndUpdate(
    { _id: departmentId, createdBy, facultyIds: { $ne: facultyId } },
    { $push: { facultyIds: facultyId } },
    { new: true }
  );
};

/**
 * Generate full department analytics
 */
const getDepartmentAnalytics = async (departmentId, createdBy) => {
  const [department, facultyList, students, programs] = await Promise.all([
    Department.findOne({ _id: departmentId, createdBy }),
    Faculty.find({ departmentId, createdBy }),
    Student.find({ departmentId, createdBy }),
    Program.find({ _id: { $in: [] } }),
  ]);

  if (!department) return null;

  const programIds = department.programs.map((p) => p.programId);
  const [programDocs, curriculumReports, gapAnalyses] = await Promise.all([
    Program.find({ _id: { $in: programIds } }),
    CurriculumReport.find({ programId: { $in: programIds } }),
    GapAnalysis.find({ programId: { $in: programIds } }),
  ]);

  return generateDepartmentAnalytics({
    department,
    programs: programDocs,
    facultyList,
    students,
    curriculumReports,
    gapAnalyses,
  });
};

const deleteDepartment = async (departmentId, createdBy) => {
  return Department.findOneAndDelete({ _id: departmentId, createdBy });
};

module.exports = {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  syncDepartmentCounts,
  addProgram,
  addFacultyToDepartment,
  getDepartmentAnalytics,
  deleteDepartment,
};
