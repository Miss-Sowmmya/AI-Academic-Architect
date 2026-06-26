const facultyService = require('../services/facultyService');

// @desc    Create faculty
// @route   POST /api/faculty
// @access  Private
const createFaculty = async (req, res) => {
  const faculty = await facultyService.createFaculty(req.body, req.user.id);
  res.status(201).json({ success: true, message: 'Faculty created.', data: { faculty } });
};

// @desc    Get all faculty
// @route   GET /api/faculty
// @access  Private
const getFaculty = async (req, res) => {
  const result = await facultyService.getFacultyList({ ...req.query, createdBy: req.user.id });
  res.json({ success: true, data: result });
};

// @desc    Get single faculty
// @route   GET /api/faculty/:id
// @access  Private
const getFacultyMember = async (req, res) => {
  const faculty = await facultyService.getFacultyById(req.params.id, req.user.id);
  if (!faculty) return res.status(404).json({ success: false, message: 'Faculty not found.' });
  res.json({ success: true, data: { faculty } });
};

// @desc    Update faculty
// @route   PUT /api/faculty/:id
// @access  Private
const updateFaculty = async (req, res) => {
  const faculty = await facultyService.updateFaculty(req.params.id, req.body, req.user.id);
  if (!faculty) return res.status(404).json({ success: false, message: 'Faculty not found.' });
  res.json({ success: true, message: 'Faculty updated.', data: { faculty } });
};

// @desc    Assign subject to faculty
// @route   POST /api/faculty/:id/assign-subject
// @access  Private
const assignSubject = async (req, res) => {
  const faculty = await facultyService.assignSubject(req.params.id, req.body, req.user.id);
  if (!faculty) return res.status(404).json({ success: false, message: 'Faculty not found.' });
  res.json({ success: true, message: 'Subject assigned.', data: { faculty } });
};

// @desc    Remove subject from faculty
// @route   DELETE /api/faculty/:id/subjects/:subjectId
// @access  Private
const unassignSubject = async (req, res) => {
  const { section } = req.query;
  const faculty = await facultyService.unassignSubject(
    req.params.id, req.params.subjectId, section, req.user.id
  );
  if (!faculty) return res.status(404).json({ success: false, message: 'Faculty not found.' });
  res.json({ success: true, message: 'Subject removed.', data: { faculty } });
};

// @desc    Update availability
// @route   PUT /api/faculty/:id/availability
// @access  Private
const updateAvailability = async (req, res) => {
  const { availability } = req.body;
  const faculty = await facultyService.updateAvailability(req.params.id, availability, req.user.id);
  if (!faculty) return res.status(404).json({ success: false, message: 'Faculty not found.' });
  res.json({ success: true, message: 'Availability updated.', data: { faculty } });
};

// @desc    Get available faculty for a slot
// @route   GET /api/faculty/available-for-slot
// @access  Private
const getAvailableForSlot = async (req, res) => {
  const { departmentId, day, period } = req.query;
  if (!departmentId || !day || !period) {
    return res.status(400).json({ success: false, message: 'departmentId, day, and period are required.' });
  }
  const faculty = await facultyService.getAvailableFacultyForSlot(
    departmentId, day, parseInt(period), req.user.id
  );
  res.json({ success: true, data: { faculty } });
};

// @desc    Get workload analytics for department
// @route   GET /api/faculty/workload-analytics
// @access  Private
const getWorkloadAnalytics = async (req, res) => {
  const { departmentId } = req.query;
  if (!departmentId) {
    return res.status(400).json({ success: false, message: 'departmentId is required.' });
  }
  const analytics = await facultyService.getDepartmentWorkloadAnalytics(departmentId, req.user.id);
  res.json({ success: true, data: { analytics } });
};

// @desc    Get faculty by domain
// @route   GET /api/faculty/by-domain
// @access  Private
const getByDomain = async (req, res) => {
  const { domain, departmentId } = req.query;
  if (!domain || !departmentId) {
    return res.status(400).json({ success: false, message: 'domain and departmentId are required.' });
  }
  const faculty = await facultyService.getFacultyByDomain(domain, departmentId, req.user.id);
  res.json({ success: true, data: { faculty } });
};

// @desc    Delete faculty
// @route   DELETE /api/faculty/:id
// @access  Private
const deleteFaculty = async (req, res) => {
  const faculty = await facultyService.deleteFaculty(req.params.id, req.user.id);
  if (!faculty) return res.status(404).json({ success: false, message: 'Faculty not found.' });
  res.json({ success: true, message: 'Faculty deleted.' });
};

module.exports = {
  createFaculty, getFaculty, getFacultyMember, updateFaculty, assignSubject,
  unassignSubject, updateAvailability, getAvailableForSlot, getWorkloadAnalytics,
  getByDomain, deleteFaculty,
};
