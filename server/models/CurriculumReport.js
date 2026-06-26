const mongoose = require('mongoose');

const curriculumReportSchema = new mongoose.Schema(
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
    reportType: {
      type: String,
      enum: ['full', 'summary', 'gap_only', 'compliance'],
      default: 'full',
    },
    generationPrompt: {
      type: String,
      trim: true,
    },
    metrics: {
      totalSubjects: { type: Number, default: 0 },
      totalCredits: { type: Number, default: 0 },
      totalSemesters: { type: Number, default: 0 },
      coreSubjects: { type: Number, default: 0 },
      electiveSubjects: { type: Number, default: 0 },
      labSubjects: { type: Number, default: 0 },
      projectSubjects: { type: Number, default: 0 },
      curriculumHealthScore: { type: Number, min: 0, max: 100, default: 0 },
      industryAlignmentScore: { type: Number, min: 0, max: 100, default: 0 },
      timetableEfficiencyScore: { type: Number, min: 0, max: 100, default: 0 },
      facultyUtilizationScore: { type: Number, min: 0, max: 100, default: 0 },
      skillGapsCount: { type: Number, default: 0 },
      criticalGapsCount: { type: Number, default: 0 },
      conflictsCount: { type: Number, default: 0 },
    },
    semesterBreakdown: [
      {
        semester: { type: Number },
        subjectCount: { type: Number },
        credits: { type: Number },
        domains: [{ type: String }],
      },
    ],
    creditDistribution: {
      core: { type: Number, default: 0 },
      elective: { type: Number, default: 0 },
      lab: { type: Number, default: 0 },
      project: { type: Number, default: 0 },
      audit: { type: Number, default: 0 },
    },
    domainDistribution: [
      {
        domain: { type: String, trim: true },
        subjectCount: { type: Number },
        credits: { type: Number },
        percentage: { type: Number },
      },
    ],
    executiveSummary: {
      type: String,
      maxlength: [5000, 'Executive summary cannot exceed 5000 characters'],
    },
    strengths: [{ type: String, trim: true }],
    weaknesses: [{ type: String, trim: true }],
    opportunities: [{ type: String, trim: true }],
    threats: [{ type: String, trim: true }],
    actionPlan: [
      {
        priority: { type: String, enum: ['critical', 'high', 'medium', 'low'] },
        action: { type: String, trim: true },
        owner: { type: String, trim: true },
        deadline: { type: String, trim: true },
        status: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
      },
    ],
    aiGenerated: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['draft', 'generated', 'reviewed', 'approved', 'published'],
      default: 'draft',
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: { type: Date, default: null },
    version: { type: String, default: '1.0' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

curriculumReportSchema.index({ programId: 1 });
curriculumReportSchema.index({ status: 1 });

module.exports = mongoose.model('CurriculumReport', curriculumReportSchema);
