const Student = require('../models/Student');
const studentService = require('../services/studentService');

// @desc    Create student
// @route   POST /api/students
const createStudent = async (req, res) => {
  const student = await studentService.createStudent(req.body, req.user.id);
  res.status(201).json({ success: true, message: 'Student created.', data: { student } });
};

// @desc    Bulk import students
// @route   POST /api/students/bulk
const bulkImport = async (req, res) => {
  const { students, departmentId, programId } = req.body;
  if (!Array.isArray(students) || students.length === 0) {
    return res.status(400).json({ success: false, message: 'Students array is required.' });
  }
  const result = await studentService.bulkImportStudents(students, departmentId, programId, req.user.id);
  res.status(201).json({ success: true, message: `${result.inserted} students imported.`, data: result });
};

// @desc    Get all students
// @route   GET /api/students
const getStudents = async (req, res) => {
  const result = await studentService.getStudents({ ...req.query, createdBy: req.user.id });
  res.json({ success: true, data: result });
};

// @desc    Get single student
// @route   GET /api/students/:id
const getStudent = async (req, res) => {
  const student = await studentService.getStudentById(req.params.id, req.user.id);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });
  res.json({ success: true, data: { student } });
};

// @desc    Update student
// @route   PUT /api/students/:id
const updateStudent = async (req, res) => {
  const student = await Student.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });
  res.json({ success: true, message: 'Student updated.', data: { student } });
};

// @desc    Update academic records
// @route   PUT /api/students/:id/academic-records
const updateAcademicRecords = async (req, res) => {
  const { records } = req.body;
  if (!Array.isArray(records)) {
    return res.status(400).json({ success: false, message: 'Records array is required.' });
  }
  const student = await studentService.updateAcademicRecord(req.params.id, records, req.user.id);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });
  res.json({ success: true, message: 'Academic records updated.', data: { student } });
};

// @desc    Update skill profile
// @route   PUT /api/students/:id/skills
const updateSkills = async (req, res) => {
  const { skills } = req.body;
  const student = await studentService.updateSkillProfile(req.params.id, skills, req.user.id);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });
  res.json({ success: true, message: 'Skill profile updated.', data: { student } });
};

// @desc    Get skill gap analysis
// @route   GET /api/students/:id/skill-gaps
const getSkillGaps = async (req, res) => {
  const analysis = await studentService.generateSkillGapAnalysis(req.params.id, req.user.id);
  if (!analysis) return res.status(404).json({ success: false, message: 'Student not found.' });
  res.json({ success: true, data: { analysis } });
};

// @desc    Get learning progress
// @route   GET /api/students/:id/progress
const getLearningProgress = async (req, res) => {
  const progress = await studentService.getLearningProgress(req.params.id, req.user.id);
  if (!progress) return res.status(404).json({ success: false, message: 'Student not found.' });
  res.json({ success: true, data: { progress } });
};

// @desc    Get section summary
// @route   GET /api/students/section-summary
const getSectionSummary = async (req, res) => {
  const { programId, semester, section } = req.query;
  if (!programId || !semester || !section) {
    return res.status(400).json({ success: false, message: 'programId, semester, and section are required.' });
  }
  const summary = await studentService.getSectionSummary(programId, semester, section, req.user.id);
  res.json({ success: true, data: { summary } });
};

// @desc    Delete student
// @route   DELETE /api/students/:id
const deleteStudent = async (req, res) => {
  const student = await studentService.deleteStudent(req.params.id, req.user.id);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });
  res.json({ success: true, message: 'Student deleted.' });
};

module.exports = {
  createStudent, bulkImport, getStudents, getStudent, updateStudent,
  updateAcademicRecords, updateSkills, getSkillGaps, getLearningProgress,
  getSectionSummary, deleteStudent,
};
