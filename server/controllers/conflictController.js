const Timetable = require('../models/Timetable');
const Faculty = require('../models/Faculty');
const Subject = require('../models/Subject');
const Laboratory = require('../models/Laboratory');
const { detectAllConflicts, detectWorkloadConflicts, detectPrerequisiteViolations } = require('../services/conflictDetectionService');

// @desc    Run full conflict detection on a timetable
// @route   POST /api/conflicts/detect/:timetableId
// @access  Private
const detectTimetableConflicts = async (req, res) => {
  const timetable = await Timetable.findOne({ _id: req.params.timetableId, createdBy: req.user.id });
  if (!timetable) return res.status(404).json({ success: false, message: 'Timetable not found.' });

  const [facultyList, subjects, labs] = await Promise.all([
    Faculty.find({ createdBy: req.user.id, status: 'active' }),
    Subject.find({ programId: timetable.programId, isActive: true }),
    Laboratory.find({ createdBy: req.user.id }),
  ]);

  // Build lab occupancy from all labs
  const labOccupancy = [];
  for (const lab of labs) {
    for (const slot of lab.currentOccupancy || []) {
      labOccupancy.push({ ...slot.toObject(), labName: lab.name });
    }
  }

  // Room capacity map from timetable schedule
  const roomCapacityMap = {};
  const sectionStrengthMap = {};

  const report = detectAllConflicts({
    schedule: timetable.schedule || [],
    labOccupancy,
    facultyList,
    subjects,
    roomCapacityMap,
    sectionStrengthMap,
  });

  // Update timetable conflicts field
  timetable.conflicts = report.allConflicts.map((c) => ({
    type: c.type,
    description: c.message,
    slots: c.affectedSlots || [],
    resolved: false,
  }));
  await timetable.save();

  res.json({ success: true, data: { report } });
};

// @desc    Detect workload conflicts for a department
// @route   GET /api/conflicts/workload
// @access  Private
const detectWorkload = async (req, res) => {
  const { departmentId } = req.query;
  const query = { createdBy: req.user.id };
  if (departmentId) query.departmentId = departmentId;

  const facultyList = await Faculty.find({ ...query, status: 'active' });
  const conflicts = detectWorkloadConflicts(facultyList);

  res.json({
    success: true,
    data: {
      totalFaculty: facultyList.length,
      conflictsFound: conflicts.length,
      overloaded: conflicts.filter((c) => c.type === 'faculty_overload').length,
      underutilized: conflicts.filter((c) => c.type === 'faculty_underutilized').length,
      conflicts,
    },
  });
};

// @desc    Detect prerequisite violations for a program
// @route   GET /api/conflicts/prerequisites/:programId
// @access  Private
const detectPrerequisites = async (req, res) => {
  const subjects = await Subject.find({
    programId: req.params.programId,
    isActive: true,
    createdBy: req.user.id,
  });

  const conflicts = detectPrerequisiteViolations(subjects);

  res.json({
    success: true,
    data: {
      totalSubjects: subjects.length,
      violationsFound: conflicts.length,
      conflicts,
    },
  });
};

// @desc    Resolve a specific conflict (mark as resolved)
// @route   PATCH /api/conflicts/:timetableId/resolve/:conflictIndex
// @access  Private
const resolveConflict = async (req, res) => {
  const { timetableId, conflictIndex } = req.params;
  const timetable = await Timetable.findOne({ _id: timetableId, createdBy: req.user.id });
  if (!timetable) return res.status(404).json({ success: false, message: 'Timetable not found.' });

  const idx = parseInt(conflictIndex);
  if (idx < 0 || idx >= timetable.conflicts.length) {
    return res.status(400).json({ success: false, message: 'Invalid conflict index.' });
  }

  timetable.conflicts[idx].resolved = true;
  await timetable.save();

  res.json({ success: true, message: 'Conflict marked as resolved.', data: { conflict: timetable.conflicts[idx] } });
};

module.exports = { detectTimetableConflicts, detectWorkload, detectPrerequisites, resolveConflict };
