const GapAnalysis = require('../models/GapAnalysis');
const Program = require('../models/Program');
const Subject = require('../models/Subject');
const GraduateProfile = require('../models/GraduateProfile');
const curriculumIntelligenceEngine = require('../services/curriculumIntelligenceEngine');

const createGapAnalysis = async (req, res) => {
  const analysis = await GapAnalysis.create({ ...req.body, createdBy: req.user.id });
  res.status(201).json({ success: true, message: 'Gap analysis created.', data: { analysis } });
};

const getGapAnalyses = async (req, res) => {
  const { programId, status, page = 1, limit = 10 } = req.query;
  const query = { createdBy: req.user.id };
  if (programId) query.programId = programId;
  if (status) query.status = status;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await GapAnalysis.countDocuments(query);
  const analyses = await GapAnalysis.find(query)
    .populate('programId', 'name degree')
    .sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));
  res.json({ success: true, data: { analyses, pagination: { total, page: parseInt(page), limit: parseInt(limit) } } });
};

const getGapAnalysis = async (req, res) => {
  const analysis = await GapAnalysis.findOne({ _id: req.params.id, createdBy: req.user.id })
    .populate('programId', 'name degree institution');
  if (!analysis) return res.status(404).json({ success: false, message: 'Gap analysis not found.' });
  res.json({ success: true, data: { analysis } });
};

const updateGapAnalysis = async (req, res) => {
  const analysis = await GapAnalysis.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!analysis) return res.status(404).json({ success: false, message: 'Gap analysis not found.' });
  res.json({ success: true, message: 'Gap analysis updated.', data: { analysis } });
};

const deleteGapAnalysis = async (req, res) => {
  const analysis = await GapAnalysis.findOneAndDelete({ _id: req.params.id, createdBy: req.user.id });
  if (!analysis) return res.status(404).json({ success: false, message: 'Gap analysis not found.' });
  res.json({ success: true, message: 'Gap analysis deleted.' });
};

const getByProgram = async (req, res) => {
  const analysis = await GapAnalysis.findOne({ programId: req.params.programId, createdBy: req.user.id })
    .populate('programId', 'name degree');
  if (!analysis) return res.status(404).json({ success: false, message: 'No gap analysis found for this program.' });
  res.json({ success: true, data: { analysis } });
};

const generateAIGapAnalysis = async (req, res) => {
  const { programId } = req.body;

  const [subjects, profile] = await Promise.all([
    Subject.find({ programId, createdBy: req.user.id, isActive: true }),
    GraduateProfile.findOne({ programId, createdBy: req.user.id }),
  ]);

  if (!subjects.length) return res.status(400).json({ success: false, message: 'No subjects found for this program.' });

  const gapData = await curriculumIntelligenceEngine.analyzeGaps(subjects, profile);

  const existing = await GapAnalysis.findOne({ programId, createdBy: req.user.id });
  if (existing) await GapAnalysis.findByIdAndDelete(existing._id);

  const analysis = await GapAnalysis.create({
    programId,
    createdBy: req.user.id,
    aiGenerated: true,
    status: 'completed',
    ...gapData,
  });

  res.status(201).json({ success: true, message: 'Gap analysis generated.', data: { analysis } });
};

const applyRecommendation = async (req, res) => {
  const { recommendationIndex } = req.body;
  const analysis = await GapAnalysis.findOne({ _id: req.params.id, createdBy: req.user.id });
  if (!analysis) return res.status(404).json({ success: false, message: 'Gap analysis not found.' });

  const rec = analysis.recommendations[recommendationIndex];
  if (!rec) return res.status(400).json({ success: false, message: 'Recommendation not found.' });

  res.json({ success: true, message: 'Recommendation noted. Apply changes manually to subjects/curriculum.', data: { recommendation: rec } });
};

module.exports = { createGapAnalysis, getGapAnalyses, getGapAnalysis, updateGapAnalysis, deleteGapAnalysis, getByProgram, generateAIGapAnalysis, applyRecommendation };
