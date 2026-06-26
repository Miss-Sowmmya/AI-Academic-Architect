const CurriculumReport = require('../models/CurriculumReport');
const Subject = require('../models/Subject');
const GapAnalysis = require('../models/GapAnalysis');
const Timetable = require('../models/Timetable');
const curriculumIntelligenceEngine = require('../services/curriculumIntelligenceEngine');

const createReport = async (req, res) => {
  const report = await CurriculumReport.create({ ...req.body, createdBy: req.user.id });
  res.status(201).json({ success: true, message: 'Report created.', data: { report } });
};

const getReports = async (req, res) => {
  const { programId, status, page = 1, limit = 10 } = req.query;
  const query = { createdBy: req.user.id };
  if (programId) query.programId = programId;
  if (status) query.status = status;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await CurriculumReport.countDocuments(query);
  const reports = await CurriculumReport.find(query)
    .populate('programId', 'name degree')
    .sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));
  res.json({ success: true, data: { reports, pagination: { total, page: parseInt(page), limit: parseInt(limit) } } });
};

const getReport = async (req, res) => {
  const report = await CurriculumReport.findOne({ _id: req.params.id, createdBy: req.user.id })
    .populate('programId', 'name degree institution')
    .populate('approvedBy', 'name designation');
  if (!report) return res.status(404).json({ success: false, message: 'Report not found.' });
  res.json({ success: true, data: { report } });
};

const updateReport = async (req, res) => {
  const report = await CurriculumReport.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!report) return res.status(404).json({ success: false, message: 'Report not found.' });
  res.json({ success: true, message: 'Report updated.', data: { report } });
};

const deleteReport = async (req, res) => {
  const report = await CurriculumReport.findOneAndDelete({ _id: req.params.id, createdBy: req.user.id });
  if (!report) return res.status(404).json({ success: false, message: 'Report not found.' });
  res.json({ success: true, message: 'Report deleted.' });
};

const getByProgram = async (req, res) => {
  const reports = await CurriculumReport.find({ programId: req.params.programId, createdBy: req.user.id })
    .sort({ createdAt: -1 });
  res.json({ success: true, data: { reports } });
};

const generateFullReport = async (req, res) => {
  const { programId } = req.body;

  const [subjects, gapAnalysis, timetables] = await Promise.all([
    Subject.find({ programId, createdBy: req.user.id, isActive: true }),
    GapAnalysis.findOne({ programId, createdBy: req.user.id }),
    Timetable.find({ programId, createdBy: req.user.id }),
  ]);

  const reportData = await curriculumIntelligenceEngine.generateCurriculumReport(subjects, gapAnalysis, timetables);

  const existing = await CurriculumReport.findOne({ programId, createdBy: req.user.id, status: 'draft' });
  if (existing) await CurriculumReport.findByIdAndDelete(existing._id);

  const report = await CurriculumReport.create({
    programId,
    createdBy: req.user.id,
    aiGenerated: true,
    status: 'generated',
    ...reportData,
  });

  res.status(201).json({ success: true, message: 'Curriculum report generated.', data: { report } });
};

const approveReport = async (req, res) => {
  const report = await CurriculumReport.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    { status: 'approved', approvedBy: req.user.id, approvedAt: new Date() },
    { new: true }
  );
  if (!report) return res.status(404).json({ success: false, message: 'Report not found.' });
  res.json({ success: true, message: 'Report approved.', data: { report } });
};

const getReportSummary = async (req, res) => {
  const report = await CurriculumReport.findOne({ _id: req.params.id, createdBy: req.user.id })
    .select('metrics semesterBreakdown creditDistribution domainDistribution executiveSummary strengths weaknesses status');
  if (!report) return res.status(404).json({ success: false, message: 'Report not found.' });
  res.json({ success: true, data: { summary: report } });
};

module.exports = { createReport, getReports, getReport, updateReport, deleteReport, getByProgram, generateFullReport, approveReport, getReportSummary };
