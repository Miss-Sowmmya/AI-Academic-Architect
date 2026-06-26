'use strict';

const Student = require('../models/Student');
const GraduateProfile = require('../models/GraduateProfile');
const { analyseStudentSkillGaps, generateLearningProgressReport } = require('./academicIntelligenceService');

/**
 * Create a new student record
 */
const createStudent = async (data, createdBy) => {
  const student = await Student.create({ ...data, createdBy });
  return student;
};

/**
 * Bulk import students from an array
 */
const bulkImportStudents = async (studentsArray, departmentId, programId, createdBy) => {
  const docs = studentsArray.map((s) => ({
    ...s,
    departmentId,
    programId,
    createdBy,
  }));

  const result = await Student.insertMany(docs, { ordered: false });
  return {
    inserted: result.length,
    total: studentsArray.length,
  };
};

/**
 * Get students with filters and pagination
 */
const getStudents = async ({ departmentId, programId, semester, section, section: sec, status, batchYear, page = 1, limit = 20, createdBy }) => {
  const query = { createdBy };
  if (departmentId) query.departmentId = departmentId;
  if (programId) query.programId = programId;
  if (semester) query.currentSemester = parseInt(semester);
  if (sec) query.section = sec.toUpperCase();
  if (status) query.status = status;
  if (batchYear) query.batchYear = parseInt(batchYear);

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Student.countDocuments(query);
  const students = await Student.find(query)
    .populate('programId', 'name degree')
    .populate('departmentId', 'name shortName')
    .sort({ name: 1 })
    .skip(skip)
    .limit(parseInt(limit));

  return {
    students,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / parseInt(limit)),
    },
  };
};

/**
 * Get single student with full academic data
 */
const getStudentById = async (studentId, createdBy) => {
  const student = await Student.findOne({ _id: studentId, createdBy })
    .populate('programId', 'name degree duration totalCredits')
    .populate('departmentId', 'name shortName')
    .populate('currentSubjects.subjectId', 'name code credits domain')
    .populate('completedSubjects.subjectId', 'name code domain');

  if (!student) return null;
  return student;
};

/**
 * Update academic records for a student
 */
const updateAcademicRecord = async (studentId, semesterRecords, createdBy) => {
  const student = await Student.findOne({ _id: studentId, createdBy });
  if (!student) return null;

  // Remove existing records for this semester and replace
  const semester = semesterRecords[0]?.semester;
  student.academicRecords = [
    ...student.academicRecords.filter((r) => r.semester !== semester),
    ...semesterRecords,
  ];

  await student.save();
  return student;
};

/**
 * Update student skill profile
 */
const updateSkillProfile = async (studentId, skills, createdBy) => {
  const student = await Student.findOneAndUpdate(
    { _id: studentId, createdBy },
    { $set: { skillProfile: skills } },
    { new: true, runValidators: true }
  );
  return student;
};

/**
 * Generate skill gap analysis for a student
 */
const generateSkillGapAnalysis = async (studentId, createdBy) => {
  const student = await Student.findOne({ _id: studentId, createdBy });
  if (!student) return null;

  // Get program required skills from graduate profile
  const graduateProfile = await GraduateProfile.findOne({ programId: student.programId });
  const requiredSkills = graduateProfile?.requiredSkills || [];

  const analysis = analyseStudentSkillGaps(student, requiredSkills);

  // Save gaps back to student
  await Student.findByIdAndUpdate(studentId, { $set: { skillGaps: analysis.skillGaps } });

  return analysis;
};

/**
 * Generate learning progress report
 */
const getLearningProgress = async (studentId, createdBy) => {
  const student = await Student.findOne({ _id: studentId, createdBy });
  if (!student) return null;
  return generateLearningProgressReport(student);
};

/**
 * Get section-wise summary
 */
const getSectionSummary = async (programId, semester, section, createdBy) => {
  const students = await Student.find({
    programId,
    currentSemester: semester,
    section: section.toUpperCase(),
    createdBy,
    status: 'active',
  });

  const avgCGPA = students.length > 0
    ? Math.round((students.reduce((sum, s) => sum + (s.cgpa || 0), 0) / students.length) * 100) / 100
    : 0;

  const backlogCount = students.reduce((sum, s) => sum + (s.activeBacklogs || 0), 0);

  return {
    section: section.toUpperCase(),
    semester,
    totalStudents: students.length,
    averageCGPA: avgCGPA,
    totalActiveBacklogs: backlogCount,
    studentsWithBacklogs: students.filter((s) => (s.activeBacklogs || 0) > 0).length,
    topStudents: students
      .sort((a, b) => (b.cgpa || 0) - (a.cgpa || 0))
      .slice(0, 5)
      .map((s) => ({ name: s.name, registerNumber: s.registerNumber, cgpa: s.cgpa })),
  };
};

/**
 * Delete student
 */
const deleteStudent = async (studentId, createdBy) => {
  return Student.findOneAndDelete({ _id: studentId, createdBy });
};

module.exports = {
  createStudent,
  bulkImportStudents,
  getStudents,
  getStudentById,
  updateAcademicRecord,
  updateSkillProfile,
  generateSkillGapAnalysis,
  getLearningProgress,
  getSectionSummary,
  deleteStudent,
};
