const KnowledgeGraph = require('../models/KnowledgeGraph');
const Subject = require('../models/Subject');
const GraduateProfile = require('../models/GraduateProfile');
const geminiService = require('../services/geminiService');
const knowledgeGraphEngine = require('../services/knowledgeGraphEngine');

const createGraph = async (req, res) => {
  const graph = await KnowledgeGraph.create({ ...req.body, createdBy: req.user.id });
  res.status(201).json({ success: true, message: 'Knowledge graph created.', data: { graph } });
};

const getGraphs = async (req, res) => {
  const { programId, page = 1, limit = 10 } = req.query;
  const query = { createdBy: req.user.id };
  if (programId) query.programId = programId;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await KnowledgeGraph.countDocuments(query);
  const graphs = await KnowledgeGraph.find(query)
    .populate('programId', 'name degree')
    .sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));
  res.json({ success: true, data: { graphs, pagination: { total, page: parseInt(page), limit: parseInt(limit) } } });
};

const getGraph = async (req, res) => {
  const graph = await KnowledgeGraph.findOne({ _id: req.params.id, createdBy: req.user.id })
    .populate('programId', 'name degree')
    .populate('nodes.subjectId', 'name code credits');
  if (!graph) return res.status(404).json({ success: false, message: 'Knowledge graph not found.' });
  res.json({ success: true, data: { graph } });
};

const updateGraph = async (req, res) => {
  const graph = await KnowledgeGraph.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!graph) return res.status(404).json({ success: false, message: 'Knowledge graph not found.' });
  res.json({ success: true, message: 'Graph updated.', data: { graph } });
};

const deleteGraph = async (req, res) => {
  const graph = await KnowledgeGraph.findOneAndDelete({ _id: req.params.id, createdBy: req.user.id });
  if (!graph) return res.status(404).json({ success: false, message: 'Knowledge graph not found.' });
  res.json({ success: true, message: 'Knowledge graph deleted.' });
};

const getGraphByProgram = async (req, res) => {
  const graph = await KnowledgeGraph.findOne({ programId: req.params.programId, createdBy: req.user.id })
    .populate('nodes.subjectId', 'name code credits semester');
  if (!graph) return res.status(404).json({ success: false, message: 'No knowledge graph for this program.' });
  res.json({ success: true, data: { graph } });
};

const generateAIGraph = async (req, res) => {
  const { programId, graduateProfileId } = req.body;

  const [subjects, profile] = await Promise.all([
    Subject.find({ programId, createdBy: req.user.id, isActive: true }).sort({ semester: 1 }),
    GraduateProfile.findById(graduateProfileId),
  ]);

  if (!subjects.length) return res.status(400).json({ success: false, message: 'No subjects found for this program. Add subjects first.' });

  const existing = await KnowledgeGraph.findOne({ programId, createdBy: req.user.id });
  if (existing) await KnowledgeGraph.findByIdAndDelete(existing._id);

  const graphData = await knowledgeGraphEngine.buildGraph(subjects, profile);

  const graph = await KnowledgeGraph.create({
    programId,
    createdBy: req.user.id,
    aiGenerated: true,
    ...graphData,
  });

  res.status(201).json({ success: true, message: 'Knowledge graph generated.', data: { graph } });
};

const getLearningPath = async (req, res) => {
  const { targetSubjectId } = req.query;
  const graph = await KnowledgeGraph.findOne({ _id: req.params.id, createdBy: req.user.id });
  if (!graph) return res.status(404).json({ success: false, message: 'Knowledge graph not found.' });

  const path = knowledgeGraphEngine.findLearningPath(graph, targetSubjectId);
  res.json({ success: true, data: { learningPath: path } });
};

const addNode = async (req, res) => {
  const graph = await KnowledgeGraph.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    { $push: { nodes: req.body } },
    { new: true }
  );
  if (!graph) return res.status(404).json({ success: false, message: 'Knowledge graph not found.' });
  graph.metrics.totalNodes = graph.nodes.length;
  await graph.save();
  res.json({ success: true, message: 'Node added.', data: { graph } });
};

const addEdge = async (req, res) => {
  const graph = await KnowledgeGraph.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    { $push: { edges: req.body } },
    { new: true }
  );
  if (!graph) return res.status(404).json({ success: false, message: 'Knowledge graph not found.' });
  graph.metrics.totalEdges = graph.edges.length;
  await graph.save();
  res.json({ success: true, message: 'Edge added.', data: { graph } });
};

const removeNode = async (req, res) => {
  const graph = await KnowledgeGraph.findOne({ _id: req.params.id, createdBy: req.user.id });
  if (!graph) return res.status(404).json({ success: false, message: 'Knowledge graph not found.' });

  graph.nodes = graph.nodes.filter((n) => n.id !== req.params.nodeId);
  graph.edges = graph.edges.filter((e) => e.source !== req.params.nodeId && e.target !== req.params.nodeId);
  graph.metrics.totalNodes = graph.nodes.length;
  graph.metrics.totalEdges = graph.edges.length;
  await graph.save();

  res.json({ success: true, message: 'Node removed.', data: { graph } });
};

module.exports = { createGraph, getGraphs, getGraph, updateGraph, deleteGraph, getGraphByProgram, generateAIGraph, getLearningPath, addNode, addEdge, removeNode };
