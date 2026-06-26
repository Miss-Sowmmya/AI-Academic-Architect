const mongoose = require('mongoose');

const gapItemSchema = new mongoose.Schema(
  {
    skillName: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['technical', 'tool', 'domain', 'soft', 'emerging'],
      default: 'technical',
    },
    priority: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      default: 'medium',
    },
    industryDemandPercent: { type: Number, min: 0, max: 100 },
    curriculumCoveragePercent: { type: Number, min: 0, max: 100, default: 0 },
    gapScore: { type: Number, min: 0, max: 100 },
    description: { type: String, trim: true },
    recommendedAction: { type: String, trim: true },
    targetSemester: { type: Number, min: 1, max: 12 },
    creditImpact: { type: Number, default: 0 },
    relatedSubjects: [{ type: String, trim: true }],
    sources: [{ type: String, trim: true }],
  },
  { _id: false }
);

const overlapItemSchema = new mongoose.Schema(
  {
    subject1: { type: String, trim: true },
    subject2: { type: String, trim: true },
    overlapPercent: { type: Number, min: 0, max: 100 },
    overlappingTopics: [{ type: String, trim: true }],
    recommendation: { type: String, trim: true },
    severity: { type: String, enum: ['critical', 'moderate', 'minor'] },
  },
  { _id: false }
);

const gapAnalysisSchema = new mongoose.Schema(
  {
    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Program',
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    analysisType: {
      type: String,
      enum: ['industry', 'peer_comparison', 'competency', 'full'],
      default: 'full',
    },
    benchmarkSource: {
      type: String,
      default: '2024 Industry Job Description Analysis',
      trim: true,
    },
    skillGaps: [gapItemSchema],
    subjectOverlaps: [overlapItemSchema],
    missingDomains: [
      {
        domain: { type: String, trim: true },
        description: { type: String, trim: true },
        priority: { type: String, enum: ['critical', 'high', 'medium', 'low'] },
      },
    ],
    scores: {
      curriculumHealth: { type: Number, min: 0, max: 100, default: 0 },
      industryAlignment: { type: Number, min: 0, max: 100, default: 0 },
      skillCoverage: { type: Number, min: 0, max: 100, default: 0 },
      overlapScore: { type: Number, min: 0, max: 100, default: 100 },
      overallScore: { type: Number, min: 0, max: 100, default: 0 },
    },
    recommendations: [
      {
        priority: { type: String, enum: ['critical', 'high', 'medium', 'low'] },
        action: { type: String, trim: true },
        impact: { type: String, trim: true },
        effort: { type: String, enum: ['low', 'medium', 'high'] },
      },
    ],
    aiGenerated: { type: Boolean, default: false },
    rawAiResponse: { type: String, select: false },
    status: {
      type: String,
      enum: ['draft', 'completed', 'reviewed'],
      default: 'draft',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

gapAnalysisSchema.index({ programId: 1 });
gapAnalysisSchema.index({ 'scores.overallScore': -1 });

module.exports = mongoose.model('GapAnalysis', gapAnalysisSchema);
