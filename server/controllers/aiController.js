const geminiService = require('../services/geminiService');
const Program = require('../models/Program');
const GraduateProfile = require('../models/GraduateProfile');
const Subject = require('../models/Subject');
const Syllabus = require('../models/Syllabus');
const KnowledgeGraph = require('../models/KnowledgeGraph');
const GapAnalysis = require('../models/GapAnalysis');
const Timetable = require('../models/Timetable');
const CurriculumReport = require('../models/CurriculumReport');
const Faculty = require('../models/Faculty');
const knowledgeGraphEngine = require('../services/knowledgeGraphEngine');
const curriculumIntelligenceEngine = require('../services/curriculumIntelligenceEngine');
const recommendationEngine = require('../services/recommendationEngine');
const { optimizeTimetable, DEFAULT_TIME_SLOTS } = require('../services/timetableOptimizationService');

// @desc    Analyze a graduate goal and extract structured profile
// @route   POST /api/ai/analyze-goal
const analyzeGoal = async (req, res) => {
  const { goal, context } = req.body;
  const analysis = await geminiService.analyzeGraduateGoal(goal, context || {});
  res.json({ success: true, message: 'Graduate goal analyzed.', data: { analysis } });
};

// @desc    Generate full curriculum from graduate profile
// @route   POST /api/ai/generate-curriculum
const generateCurriculum = async (req, res) => {
  const { programId, graduateProfileId } = req.body;

  const [program, profile] = await Promise.all([
    Program.findById(programId),
    GraduateProfile.findById(graduateProfileId),
  ]);

  if (!program) return res.status(404).json({ success: false, message: 'Program not found.' });
  if (!profile) return res.status(404).json({ success: false, message: 'Graduate profile not found.' });

  const curriculumData = await geminiService.generateCurriculum(profile, program);

  // Persist generated subjects
  const subjectDocs = (curriculumData.subjects || []).map((s) => ({
    programId,
    createdBy: req.user.id,
    aiGenerated: true,
    name: s.name,
    shortName: s.shortName,
    code: s.code,
    semester: s.semester,
    credits: s.credits,
    type: s.type,
    category: s.category,
    domain: s.domain,
    hoursPerWeek: s.hoursPerWeek || 3,
    creditBreakdown: s.creditBreakdown || { lecture: s.credits, tutorial: 0, practical: 0 },
    skills: s.skills || [],
    industryDemand: s.industryDemand || 0,
    learningOutcomes: s.learningOutcomes || [],
    assessmentPattern: s.assessmentPattern || { continuous: 40, endSemester: 60 },
  }));

  await Subject.deleteMany({ programId, aiGenerated: true });
  const createdSubjects = await Subject.insertMany(subjectDocs, { ordered: false });

  // Update program total credits
  const totalCredits = subjectDocs.reduce((sum, s) => sum + (s.credits || 0), 0);
  await Program.findByIdAndUpdate(programId, { totalCredits });

  res.status(201).json({
    success: true,
    message: `Curriculum generated: ${createdSubjects.length} subjects created.`,
    data: {
      subjectsCreated: createdSubjects.length,
      totalCredits,
      semesterSummary: curriculumData.semesterSummary || [],
    },
  });
};

// @desc    Generate AI syllabus for a subject
// @route   POST /api/ai/generate-syllabus
const generateSyllabus = async (req, res) => {
  const { subjectId, programId } = req.body;

  const subject = await Subject.findById(subjectId).populate('prerequisites.subjectId', 'name');
  if (!subject) return res.status(404).json({ success: false, message: 'Subject not found.' });

  const existing = await Syllabus.findOne({ subjectId });
  if (existing) await Syllabus.findByIdAndDelete(existing._id);

  const syllabusData = await geminiService.generateSyllabus(subject);

  const syllabus = await Syllabus.create({
    subjectId,
    programId: programId || subject.programId,
    createdBy: req.user.id,
    aiGenerated: true,
    status: 'draft',
    ...syllabusData,
  });

  res.status(201).json({ success: true, message: 'Syllabus generated.', data: { syllabus } });
};

// @desc    Generate knowledge graph
// @route   POST /api/ai/generate-knowledge-graph
const generateKnowledgeGraph = async (req, res) => {
  const { programId, subjects: subjectIds } = req.body;

  const subjects = await Subject.find({
    programId,
    isActive: true,
    ...(subjectIds?.length ? { _id: { $in: subjectIds } } : {}),
  }).sort({ semester: 1 });

  if (!subjects.length) return res.status(400).json({ success: false, message: 'No subjects found.' });

  const profile = await GraduateProfile.findOne({ programId });
  const graphData = await knowledgeGraphEngine.buildGraph(subjects, profile);

  const existing = await KnowledgeGraph.findOne({ programId });
  if (existing) await KnowledgeGraph.findByIdAndDelete(existing._id);

  const graph = await KnowledgeGraph.create({
    programId,
    createdBy: req.user.id,
    aiGenerated: true,
    ...graphData,
  });

  res.status(201).json({ success: true, message: 'Knowledge graph generated.', data: { graph } });
};

// @desc    Analyze skill gaps for a program
// @route   POST /api/ai/analyze-gaps
const analyzeGaps = async (req, res) => {
  const { programId } = req.body;

  const [subjects, profile] = await Promise.all([
    Subject.find({ programId, createdBy: req.user.id, isActive: true }),
    GraduateProfile.findOne({ programId }),
  ]);

  if (!subjects.length) return res.status(400).json({ success: false, message: 'No subjects found for this program.' });

  const gapData = await curriculumIntelligenceEngine.analyzeGaps(subjects, profile);

  const existing = await GapAnalysis.findOne({ programId });
  if (existing) await GapAnalysis.findByIdAndDelete(existing._id);

  const analysis = await GapAnalysis.create({
    programId,
    createdBy: req.user.id,
    aiGenerated: true,
    status: 'completed',
    ...gapData,
  });

  res.status(201).json({ success: true, message: 'Gap analysis completed.', data: { analysis } });
};

// @desc    Generate timetable with AI optimization
// @route   POST /api/ai/generate-timetable
const generateTimetable = async (req, res) => {
  const { programId, semester, section = 'A', workingDays } = req.body;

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

  const existing = await Timetable.findOne({ programId, semester: parseInt(semester), section });
  if (existing) await Timetable.findByIdAndDelete(existing._id);

  const timetable = await Timetable.create({
    programId,
    semester: parseInt(semester),
    section,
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
    message: 'AI timetable generated.',
    data: { timetable, optimization: result.optimization, conflictSummary: result.conflicts.summary },
  });
};

// @desc    Get academic recommendations for a program
// @route   POST /api/ai/recommendations
const getRecommendations = async (req, res) => {
  const { programId } = req.body;

  const [subjects, facultyList, gapAnalysis, curriculumReport, profile] = await Promise.all([
    Subject.find({ programId, createdBy: req.user.id, isActive: true }),
    Faculty.find({ createdBy: req.user.id, status: 'active' }),
    GapAnalysis.findOne({ programId }),
    CurriculumReport.findOne({ programId }).sort({ createdAt: -1 }),
    GraduateProfile.findOne({ programId }),
  ]);

  const recommendations = recommendationEngine.generateAllRecommendations({
    subjects,
    facultyList,
    gapAnalysis,
    curriculumReport,
    graduateProfile: profile,
  });

  // Also try AI-enhanced recommendations if context is rich
  if (subjects.length > 3) {
    try {
      const aiRecs = await geminiService.getAcademicRecommendations({
        programId,
        subjectCount: subjects.length,
        gapCount: gapAnalysis?.skillGaps?.length || 0,
        criticalGaps: gapAnalysis?.skillGaps?.filter((g) => g.priority === 'critical').map((g) => g.skillName) || [],
        industryAlignment: gapAnalysis?.scores?.industryAlignment || 0,
        curriculumHealth: curriculumReport?.metrics?.curriculumHealthScore || 0,
      });
      recommendations.aiInsights = aiRecs;
    } catch (err) {
      console.warn('AI recommendations fallback to local engine:', err.message);
    }
  }

  res.json({ success: true, data: { recommendations } });
};

// @desc    Chat with AI Academic Copilot
// @route   POST /api/ai/chat
const chat = async (req, res) => {
  const { message, context } = req.body;

  // Enrich context with live program data if programId provided
  let enrichedContext = context || {};
  if (context?.programId) {
    try {
      const [subjects, gapAnalysis, timetable, report] = await Promise.all([
        Subject.find({ programId: context.programId, isActive: true }).select('name semester credits domain type'),
        GapAnalysis.findOne({ programId: context.programId }),
        Timetable.findOne({ programId: context.programId }).sort({ semester: -1 }),
        CurriculumReport.findOne({ programId: context.programId }).sort({ createdAt: -1 }),
      ]);
      enrichedContext = {
        ...enrichedContext,
        totalSubjects: subjects.length,
        skillGaps: gapAnalysis?.skillGaps?.length || 0,
        criticalGaps: gapAnalysis?.skillGaps?.filter((g) => g.priority === 'critical').map((g) => g.skillName) || [],
        timetableScore: timetable?.optimizationScore || 0,
        curriculumHealth: report?.metrics?.curriculumHealthScore || 0,
        industryAlignment: report?.metrics?.industryAlignmentScore || 0,
      };
    } catch {
      // proceed with original context
    }
  }

  const reply = await geminiService.chatWithCopilot(message, enrichedContext);
  res.json({ success: true, data: { reply, timestamp: new Date().toISOString() } });
};

// @desc    Run full AI pipeline (goal → curriculum → knowledge graph → gaps)
// @route   POST /api/ai/pipeline
const runFullPipeline = async (req, res) => {
  const { goal, programId } = req.body;

  const program = await Program.findById(programId);
  if (!program) return res.status(404).json({ success: false, message: 'Program not found.' });

  const pipeline = { steps: [], results: {} };
  const step = (n, name, status = 'completed') => {
    pipeline.steps.push({ step: n, name, status, completedAt: new Date() });
  };

  // Step 1: Analyze goal
  const goalAnalysis = await geminiService.analyzeGraduateGoal(goal, { program: program.name });
  step(1, 'Analyzing graduate goal');
  pipeline.results.goalAnalysis = goalAnalysis;

  // Step 2: Upsert graduate profile
  await GraduateProfile.findOneAndUpdate(
    { programId, createdBy: req.user.id },
    {
      programId, createdBy: req.user.id, aiGenerated: true, status: 'completed',
      graduateTitle: goalAnalysis.graduateTitle,
      visionStatement: goalAnalysis.visionStatement,
      targetIndustries: goalAnalysis.targetIndustries,
      targetRoles: goalAnalysis.targetRoles,
      requiredSkills: goalAnalysis.requiredSkills,
      coreCompetencies: goalAnalysis.coreCompetencies,
      programOutcomes: goalAnalysis.programOutcomes,
      industryAlignmentScore: goalAnalysis.industryAlignmentScore,
    },
    { upsert: true, new: true }
  );
  step(2, 'Creating graduate profile');

  // Step 3: Generate curriculum
  const curriculumData = await geminiService.generateCurriculum(goalAnalysis, program);
  step(3, 'Generating curriculum structure');

  // Step 4: Persist subjects
  const subjectDocs = (curriculumData.subjects || []).map((s) => ({
    programId, createdBy: req.user.id, aiGenerated: true,
    name: s.name, shortName: s.shortName, code: s.code,
    semester: s.semester, credits: s.credits, type: s.type,
    category: s.category, domain: s.domain, hoursPerWeek: s.hoursPerWeek || 3,
    creditBreakdown: s.creditBreakdown || { lecture: s.credits, tutorial: 0, practical: 0 },
    skills: s.skills || [], industryDemand: s.industryDemand || 0,
    learningOutcomes: s.learningOutcomes || [],
    assessmentPattern: s.assessmentPattern || { continuous: 40, endSemester: 60 },
  }));

  await Subject.deleteMany({ programId, aiGenerated: true });
  const subjects = await Subject.insertMany(subjectDocs, { ordered: false });
  step(4, 'Generating subjects');
  pipeline.results.subjectsCreated = subjects.length;

  // Step 5: Build knowledge graph
  const graphData = await knowledgeGraphEngine.buildGraph(subjects, goalAnalysis);
  await KnowledgeGraph.findOneAndDelete({ programId });
  await KnowledgeGraph.create({ programId, createdBy: req.user.id, aiGenerated: true, ...graphData });
  step(5, 'Building knowledge graph');

  // Step 6: Gap analysis
  const gapData = await curriculumIntelligenceEngine.analyzeGaps(subjects, goalAnalysis);
  await GapAnalysis.findOneAndDelete({ programId });
  await GapAnalysis.create({ programId, createdBy: req.user.id, aiGenerated: true, status: 'completed', ...gapData });
  step(6, 'Performing gap analysis');
  pipeline.results.gapAnalysis = { gaps: gapData.skillGaps?.length || 0, score: gapData.scores?.overallScore || 0 };

  // Step 7: Curriculum report
  const reportData = await curriculumIntelligenceEngine.generateCurriculumReport(subjects, gapData, []);
  await CurriculumReport.findOneAndDelete({ programId, status: 'draft' });
  await CurriculumReport.create({ programId, createdBy: req.user.id, aiGenerated: true, status: 'generated', ...reportData });
  step(7, 'Generating curriculum report');

  // Update program credits
  const totalCredits = subjectDocs.reduce((sum, s) => sum + (s.credits || 0), 0);
  await Program.findByIdAndUpdate(programId, { totalCredits, status: 'active' });
  step(8, 'Finalizing academic plan');

  res.status(201).json({
    success: true,
    message: 'AI academic pipeline completed successfully.',
    data: {
      pipeline,
      summary: {
        graduateTitle: goalAnalysis.graduateTitle,
        subjectsGenerated: subjects.length,
        totalCredits,
        skillGapsFound: gapData.skillGaps?.length || 0,
        curriculumHealthScore: reportData.metrics?.curriculumHealthScore || 0,
        industryAlignment: gapData.scores?.industryAlignment || 0,
      },
    },
  });
};

module.exports = { analyzeGoal, generateCurriculum, generateSyllabus, generateKnowledgeGraph, analyzeGaps, generateTimetable, getRecommendations, chat, runFullPipeline };
