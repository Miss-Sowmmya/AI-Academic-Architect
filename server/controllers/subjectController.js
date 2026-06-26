const Subject = require('../models/Subject');
const Faculty = require('../models/Faculty');

const createSubject = async (req, res) => {
  const subject = await Subject.create({ ...req.body, createdBy: req.user.id });
  res.status(201).json({ success: true, message: 'Subject created.', data: { subject } });
};

const getSubjects = async (req, res) => {
  const { programId, semester, type, domain, page = 1, limit = 50 } = req.query;
  const query = { createdBy: req.user.id, isActive: true };
  if (programId) query.programId = programId;
  if (semester) query.semester = parseInt(semester);
  if (type) query.type = type;
  if (domain) query.domain = domain;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Subject.countDocuments(query);
  const subjects = await Subject.find(query)
    .populate('programId', 'name degree')
    .populate('facultyAssigned', 'name designation')
    .sort({ semester: 1, name: 1 })
    .skip(skip).limit(parseInt(limit));

  res.json({ success: true, data: { subjects, pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) } } });
};

const getSubject = async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.id, createdBy: req.user.id })
    .populate('programId', 'name degree')
    .populate('facultyAssigned', 'name designation email')
    .populate('prerequisites.subjectId', 'name code semester');
  if (!subject) return res.status(404).json({ success: false, message: 'Subject not found.' });
  res.json({ success: true, data: { subject } });
};

const updateSubject = async (req, res) => {
  const subject = await Subject.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!subject) return res.status(404).json({ success: false, message: 'Subject not found.' });
  res.json({ success: true, message: 'Subject updated.', data: { subject } });
};

const deleteSubject = async (req, res) => {
  const subject = await Subject.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    { isActive: false },
    { new: true }
  );
  if (!subject) return res.status(404).json({ success: false, message: 'Subject not found.' });
  res.json({ success: true, message: 'Subject deactivated.' });
};

const bulkCreateSubjects = async (req, res) => {
  const { subjects, programId } = req.body;
  const docs = subjects.map((s) => ({ ...s, programId, createdBy: req.user.id }));
  const created = await Subject.insertMany(docs, { ordered: false });
  res.status(201).json({ success: true, message: `${created.length} subjects created.`, data: { count: created.length } });
};

const getSubjectsBySemester = async (req, res) => {
  const { programId } = req.query;
  if (!programId) return res.status(400).json({ success: false, message: 'programId is required.' });

  const subjects = await Subject.find({ programId, createdBy: req.user.id, isActive: true })
    .populate('facultyAssigned', 'name designation')
    .sort({ semester: 1, name: 1 });

  const grouped = {};
  for (const s of subjects) {
    const sem = s.semester;
    if (!grouped[sem]) grouped[sem] = { semester: sem, subjects: [], totalCredits: 0, count: 0 };
    grouped[sem].subjects.push(s);
    grouped[sem].totalCredits += s.credits || 0;
    grouped[sem].count += 1;
  }

  res.json({ success: true, data: { semesters: Object.values(grouped) } });
};

const assignFaculty = async (req, res) => {
  const { facultyId, facultyName } = req.body;
  const faculty = await Faculty.findById(facultyId);
  const subject = await Subject.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    { facultyAssigned: facultyId, facultyName: facultyName || faculty?.name },
    { new: true }
  );
  if (!subject) return res.status(404).json({ success: false, message: 'Subject not found.' });
  res.json({ success: true, message: 'Faculty assigned.', data: { subject } });
};

const getSubjectDependencies = async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.id, createdBy: req.user.id })
    .populate('prerequisites.subjectId', 'name code semester');

  if (!subject) return res.status(404).json({ success: false, message: 'Subject not found.' });

  const dependents = await Subject.find({
    'prerequisites.subjectId': req.params.id,
    createdBy: req.user.id,
    isActive: true,
  }).select('name code semester');

  res.json({ success: true, data: { subject, prerequisites: subject.prerequisites, dependents } });
};

module.exports = { createSubject, getSubjects, getSubject, updateSubject, deleteSubject, bulkCreateSubjects, getSubjectsBySemester, assignFaculty, getSubjectDependencies };
