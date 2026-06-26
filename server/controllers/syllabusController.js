const Syllabus = require('../models/Syllabus');
const Subject = require('../models/Subject');
const geminiService = require('../services/geminiService');

const createSyllabus = async (req, res) => {
  const existing = await Syllabus.findOne({ subjectId: req.body.subjectId });
  if (existing) return res.status(400).json({ success: false, message: 'Syllabus already exists for this subject. Update the existing one.' });
  const syllabus = await Syllabus.create({ ...req.body, createdBy: req.user.id });
  res.status(201).json({ success: true, message: 'Syllabus created.', data: { syllabus } });
};

const getSyllabi = async (req, res) => {
  const { programId, status, page = 1, limit = 20 } = req.query;
  const query = { createdBy: req.user.id };
  if (programId) query.programId = programId;
  if (status) query.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Syllabus.countDocuments(query);
  const syllabi = await Syllabus.find(query)
    .populate('subjectId', 'name code semester credits type')
    .populate('programId', 'name degree')
    .sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));

  res.json({ success: true, data: { syllabi, pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) } } });
};

const getSyllabus = async (req, res) => {
  const syllabus = await Syllabus.findOne({ _id: req.params.id, createdBy: req.user.id })
    .populate('subjectId', 'name code semester credits type domain prerequisites')
    .populate('programId', 'name degree duration');
  if (!syllabus) return res.status(404).json({ success: false, message: 'Syllabus not found.' });
  res.json({ success: true, data: { syllabus } });
};

const updateSyllabus = async (req, res) => {
  const syllabus = await Syllabus.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!syllabus) return res.status(404).json({ success: false, message: 'Syllabus not found.' });
  res.json({ success: true, message: 'Syllabus updated.', data: { syllabus } });
};

const deleteSyllabus = async (req, res) => {
  const syllabus = await Syllabus.findOneAndDelete({ _id: req.params.id, createdBy: req.user.id });
  if (!syllabus) return res.status(404).json({ success: false, message: 'Syllabus not found.' });
  res.json({ success: true, message: 'Syllabus deleted.' });
};

const getSyllabusBySubject = async (req, res) => {
  const syllabus = await Syllabus.findOne({ subjectId: req.params.subjectId, createdBy: req.user.id })
    .populate('subjectId', 'name code semester credits');
  if (!syllabus) return res.status(404).json({ success: false, message: 'No syllabus found for this subject.' });
  res.json({ success: true, data: { syllabus } });
};

const updateStatus = async (req, res) => {
  const { status } = req.body;
  const syllabus = await Syllabus.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    { status },
    { new: true }
  );
  if (!syllabus) return res.status(404).json({ success: false, message: 'Syllabus not found.' });
  res.json({ success: true, message: 'Status updated.', data: { syllabus } });
};

const generateAISyllabus = async (req, res) => {
  const { subjectId, programId } = req.body;

  const subject = await Subject.findById(subjectId).populate('prerequisites.subjectId', 'name');
  if (!subject) return res.status(404).json({ success: false, message: 'Subject not found.' });

  const existing = await Syllabus.findOne({ subjectId });
  if (existing) {
    return res.status(400).json({ success: false, message: 'Syllabus already exists. Delete existing to regenerate.' });
  }

  const syllabusData = await geminiService.generateSyllabus(subject);

  const syllabus = await Syllabus.create({
    subjectId,
    programId,
    createdBy: req.user.id,
    aiGenerated: true,
    ...syllabusData,
  });

  res.status(201).json({ success: true, message: 'AI syllabus generated.', data: { syllabus } });
};

module.exports = { createSyllabus, getSyllabi, getSyllabus, updateSyllabus, deleteSyllabus, getSyllabusBySubject, updateStatus, generateAISyllabus };
