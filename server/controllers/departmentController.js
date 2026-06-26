const departmentService = require('../services/departmentService');

// @desc    Create department
// @route   POST /api/departments
// @access  Private
const createDepartment = async (req, res) => {
  const department = await departmentService.createDepartment(req.body, req.user.id);
  res.status(201).json({ success: true, message: 'Department created.', data: { department } });
};

// @desc    Get all departments
// @route   GET /api/departments
// @access  Private
const getDepartments = async (req, res) => {
  const result = await departmentService.getDepartments({ ...req.query, createdBy: req.user.id });
  res.json({ success: true, data: result });
};

// @desc    Get single department
// @route   GET /api/departments/:id
// @access  Private
const getDepartment = async (req, res) => {
  const department = await departmentService.getDepartmentById(req.params.id, req.user.id);
  if (!department) return res.status(404).json({ success: false, message: 'Department not found.' });
  res.json({ success: true, data: { department } });
};

// @desc    Update department
// @route   PUT /api/departments/:id
// @access  Private
const updateDepartment = async (req, res) => {
  const department = await departmentService.updateDepartment(req.params.id, req.body, req.user.id);
  if (!department) return res.status(404).json({ success: false, message: 'Department not found.' });
  res.json({ success: true, message: 'Department updated.', data: { department } });
};

// @desc    Sync department counts
// @route   POST /api/departments/:id/sync
// @access  Private
const syncCounts = async (req, res) => {
  const department = await departmentService.syncDepartmentCounts(req.params.id, req.user.id);
  if (!department) return res.status(404).json({ success: false, message: 'Department not found.' });
  res.json({ success: true, message: 'Department counts synced.', data: { department } });
};

// @desc    Add program to department
// @route   POST /api/departments/:id/programs
// @access  Private
const addProgram = async (req, res) => {
  const { programId } = req.body;
  if (!programId) return res.status(400).json({ success: false, message: 'programId is required.' });
  const department = await departmentService.addProgram(req.params.id, programId, req.user.id);
  if (!department) return res.status(404).json({ success: false, message: 'Department or program not found.' });
  res.json({ success: true, message: 'Program added to department.', data: { department } });
};

// @desc    Add faculty to department
// @route   POST /api/departments/:id/faculty
// @access  Private
const addFaculty = async (req, res) => {
  const { facultyId } = req.body;
  if (!facultyId) return res.status(400).json({ success: false, message: 'facultyId is required.' });
  const department = await departmentService.addFacultyToDepartment(req.params.id, facultyId, req.user.id);
  if (!department) return res.status(404).json({ success: false, message: 'Department not found.' });
  res.json({ success: true, message: 'Faculty added to department.', data: { department } });
};

// @desc    Get department analytics
// @route   GET /api/departments/:id/analytics
// @access  Private
const getAnalytics = async (req, res) => {
  const analytics = await departmentService.getDepartmentAnalytics(req.params.id, req.user.id);
  if (!analytics) return res.status(404).json({ success: false, message: 'Department not found.' });
  res.json({ success: true, data: { analytics } });
};

// @desc    Delete department
// @route   DELETE /api/departments/:id
// @access  Private
const deleteDepartment = async (req, res) => {
  const department = await departmentService.deleteDepartment(req.params.id, req.user.id);
  if (!department) return res.status(404).json({ success: false, message: 'Department not found.' });
  res.json({ success: true, message: 'Department deleted.' });
};

module.exports = {
  createDepartment, getDepartments, getDepartment, updateDepartment,
  syncCounts, addProgram, addFaculty, getAnalytics, deleteDepartment,
};
