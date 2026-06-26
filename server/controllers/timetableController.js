const Timetable = require('../models/Timetable');
const Subject = require('../models/Subject');
const Faculty = require('../models/Faculty');
const { optimizeTimetable, DEFAULT_TIME_SLOTS } = require('../services/timetableOptimizationService');
const { detectAllConflicts } = require('../services/conflictDetectionService');

const createTimetable = async (req, res) => {
  const timetable = await Timetable.create({ ...req.body, createdBy: req.user.id });
  res.status(201).json({ success: true, message: 'Timetable created.', data: { timetable } });
};

const getTimetables = async (req, res) => {
  const { programId, semester, status, page = 1, limit = 10 } = req.query;
  const query = { createdBy: req.user.id };
  if (programId) query.programId = programId;
  if (semester) query.semester = parseInt(semester);
  if (status) query.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Timetable.countDocuments(query);
  const timetables = await Timetable.find(query)
    .populate('programId', 'name degree')
    .sort({ semester: 1, createdAt: -1 }).skip(skip).limit(parseInt(limit));

  res.json({ success: true, data: { timetables, pagination: { total, page: parseInt(page), limit: parseInt(limit) } } });
};

const getTimetable = async (req, res) => {
  const timetable = await Timetable.findOne({ _id: req.params.id, createdBy: req.user.id })
    .populate('programId', 'name degree');
  if (!timetable) return res.status(404).json({ success: false, message: 'Timetable not found.' });
  res.json({ success: true, data: { timetable } });
};

const updateTimetable = async (req, res) => {
  const timetable = await Timetable.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!timetable) return res.status(404).json({ success: false, message: 'Timetable not found.' });
  res.json({ success: true, message: 'Timetable updated.', data: { timetable } });
};

const deleteTimetable = async (req, res) => {
  const timetable = await Timetable.findOneAndDelete({ _id: req.params.id, createdBy: req.user.id });
  if (!timetable) return res.status(404).json({ success: false, message: 'Timetable not found.' });
  res.json({ success: true, message: 'Timetable deleted.' });
};

const getTimetableByProgram = async (req, res) => {
  const { semester } = req.query;
  const query = { programId: req.params.programId, createdBy: req.user.id };
  if (semester) query.semester = parseInt(semester);
  const timetables = await Timetable.find(query).sort({ semester: 1 });
  res.json({ success: true, data: { timetables } });
};

const generateOptimizedTimetable = async (req, res) => {
  const { programId, semester, section = 'A', workingDays, academicYear } = req.body;

  const [subjects, facultyList] = await Promise.all([
    Subject.find({ programId, semester: parseInt(semester), isActive: true }),
    Faculty.find({ createdBy: req.user.id, status: 'active' }),
  ]);

  if (!subjects.length) return res.status(400).json({ success: false, message: 'No subjects found for this semester.' });

  const facultyAssignments = subjects.map((s) => ({
    subjectId: s._id,
    subjectName: s.name,
    facultyId: s.facultyAssigned,
    facultyName: s.facultyName,
    hoursPerWeek: s.hoursPerWeek || 3,
  }));

  const days = workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  const result = optimizeTimetable({
    subjects,
    facultyAssignments,
    facultyList,
    workingDays: days,
    timeSlots: DEFAULT_TIME_SLOTS,
    section,
  });

  const existing = await Timetable.findOne({ programId, semester: parseInt(semester), section, createdBy: req.user.id });
  if (existing) await Timetable.findByIdAndDelete(existing._id);

  const timetable = await Timetable.create({
    programId,
    semester: parseInt(semester),
    section,
    academicYear,
    workingDays: days,
    timeSlots: DEFAULT_TIME_SLOTS,
    schedule: result.schedule,
    optimizationScore: result.optimization.score,
    aiInsights: result.insights,
    conflicts: result.conflicts.allConflicts.slice(0, 20).map((c) => ({
      type: c.type,
      description: c.message,
      slots: c.affectedSlots || [],
      resolved: false,
    })),
    aiGenerated: true,
    status: result.optimization.hardConstraintsPassed ? 'optimized' : 'draft',
    createdBy: req.user.id,
  });

  res.status(201).json({
    success: true,
    message: 'Timetable generated and optimized.',
    data: { timetable, optimization: result.optimization, conflictSummary: result.conflicts.summary },
  });
};

const validateTimetable = async (req, res) => {
  const timetable = await Timetable.findOne({ _id: req.params.id, createdBy: req.user.id });
  if (!timetable) return res.status(404).json({ success: false, message: 'Timetable not found.' });

  const facultyList = await Faculty.find({ createdBy: req.user.id, status: 'active' });
  const subjects = await Subject.find({ programId: timetable.programId, isActive: true });

  const report = detectAllConflicts({ schedule: timetable.schedule || [], facultyList, subjects });

  res.json({ success: true, data: { validation: report.summary, conflicts: report.conflicts } });
};

const updateSlot = async (req, res) => {
  const { slot } = req.body;
  const timetable = await Timetable.findOne({ _id: req.params.id, createdBy: req.user.id });
  if (!timetable) return res.status(404).json({ success: false, message: 'Timetable not found.' });

  const idx = timetable.schedule.findIndex((s) => s.day === slot.day && s.period === slot.period);
  if (idx !== -1) timetable.schedule[idx] = { ...timetable.schedule[idx], ...slot };
  else timetable.schedule.push(slot);

  await timetable.save();
  res.json({ success: true, message: 'Slot updated.', data: { timetable } });
};

const publishTimetable = async (req, res) => {
  const timetable = await Timetable.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    { status: 'published' },
    { new: true }
  );
  if (!timetable) return res.status(404).json({ success: false, message: 'Timetable not found.' });
  res.json({ success: true, message: 'Timetable published.', data: { timetable } });
};

const exportTimetable = async (req, res) => {
  const timetable = await Timetable.findOne({ _id: req.params.id, createdBy: req.user.id })
    .populate('programId', 'name degree');
  if (!timetable) return res.status(404).json({ success: false, message: 'Timetable not found.' });

  const exportData = {
    program: timetable.programId,
    semester: timetable.semester,
    section: timetable.section,
    academicYear: timetable.academicYear,
    workingDays: timetable.workingDays,
    timeSlots: timetable.timeSlots,
    schedule: timetable.schedule,
    optimizationScore: timetable.optimizationScore,
    exportedAt: new Date().toISOString(),
  };

  res.json({ success: true, data: { export: exportData } });
};

module.exports = { createTimetable, getTimetables, getTimetable, updateTimetable, deleteTimetable, getTimetableByProgram, generateOptimizedTimetable, validateTimetable, updateSlot, publishTimetable, exportTimetable };
