'use strict';

const Faculty = require('../models/Faculty');
const { analyseFacultyWorkload } = require('./academicIntelligenceService');

/**
 * Create faculty
 */
const createFaculty = async (data, createdBy) => {
  return Faculty.create({ ...data, createdBy });
};

/**
 * Get faculty list with filters
 */
const getFacultyList = async ({ departmentId, designation, status, page = 1, limit = 20, createdBy }) => {
  const query = { createdBy };
  if (departmentId) query.departmentId = departmentId;
  if (designation) query.designation = designation;
  if (status) query.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Faculty.countDocuments(query);
  const faculty = await Faculty.find(query)
    .populate('departmentId', 'name shortName')
    .sort({ designation: 1, name: 1 })
    .skip(skip)
    .limit(parseInt(limit));

  return {
    faculty,
    pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) },
  };
};

/**
 * Get single faculty with full details
 */
const getFacultyById = async (facultyId, createdBy) => {
  return Faculty.findOne({ _id: facultyId, createdBy })
    .populate('departmentId', 'name shortName')
    .populate('assignedSubjects.subjectId', 'name code credits')
    .populate('assignedSubjects.programId', 'name degree');
};

/**
 * Update faculty
 */
const updateFaculty = async (facultyId, data, createdBy) => {
  return Faculty.findOneAndUpdate({ _id: facultyId, createdBy }, data, {
    new: true,
    runValidators: true,
  });
};

/**
 * Assign a subject to faculty
 */
const assignSubject = async (facultyId, subjectAssignment, createdBy) => {
  const faculty = await Faculty.findOne({ _id: facultyId, createdBy });
  if (!faculty) return null;

  // Check for duplicate assignment
  const exists = faculty.assignedSubjects.some(
    (s) =>
      s.subjectId?.toString() === subjectAssignment.subjectId?.toString() &&
      s.section === subjectAssignment.section &&
      s.isCurrent
  );

  if (!exists) {
    faculty.assignedSubjects.push({ ...subjectAssignment, isCurrent: true });
    await faculty.save();
  }

  return faculty;
};

/**
 * Remove subject from faculty
 */
const unassignSubject = async (facultyId, subjectId, section, createdBy) => {
  const faculty = await Faculty.findOne({ _id: facultyId, createdBy });
  if (!faculty) return null;

  faculty.assignedSubjects = faculty.assignedSubjects.filter(
    (s) => !(s.subjectId?.toString() === subjectId && s.section === section)
  );
  await faculty.save();
  return faculty;
};

/**
 * Update faculty availability
 */
const updateAvailability = async (facultyId, availability, createdBy) => {
  return Faculty.findOneAndUpdate(
    { _id: facultyId, createdBy },
    { $set: { availability } },
    { new: true }
  );
};

/**
 * Get available faculty for a given timeslot
 */
const getAvailableFacultyForSlot = async (departmentId, day, period, createdBy) => {
  const allFaculty = await Faculty.find({
    departmentId,
    status: 'active',
    createdBy,
  });

  return allFaculty.filter((f) => {
    const unavailable = (f.availability || []).some(
      (a) => a.day === day && a.period === period && !a.isAvailable
    );
    return !unavailable && f.currentWeeklyHours < f.maxWeeklyHours;
  });
};

/**
 * Department workload analytics
 */
const getDepartmentWorkloadAnalytics = async (departmentId, createdBy) => {
  const facultyList = await Faculty.find({ departmentId, createdBy, status: 'active' });
  return analyseFacultyWorkload(facultyList);
};

/**
 * Get faculty by specialization domain
 */
const getFacultyByDomain = async (domain, departmentId, createdBy) => {
  return Faculty.find({
    departmentId,
    createdBy,
    status: 'active',
    specialization: { $in: [domain] },
  }).select('name employeeId designation specialization currentWeeklyHours maxWeeklyHours utilizationPercent');
};

/**
 * Delete faculty
 */
const deleteFaculty = async (facultyId, createdBy) => {
  return Faculty.findOneAndDelete({ _id: facultyId, createdBy });
};

module.exports = {
  createFaculty,
  getFacultyList,
  getFacultyById,
  updateFaculty,
  assignSubject,
  unassignSubject,
  updateAvailability,
  getAvailableFacultyForSlot,
  getDepartmentWorkloadAnalytics,
  getFacultyByDomain,
  deleteFaculty,
};
