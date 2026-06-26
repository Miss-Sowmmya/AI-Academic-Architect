const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['technical', 'soft', 'domain', 'tool', 'language', 'framework', 'platform'],
      default: 'technical',
    },
    proficiencyLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert'],
      default: 'intermediate',
    },
    industryDemand: { type: Number, min: 0, max: 100, default: 0 },
    isCritical: { type: Boolean, default: false },
  },
  { _id: false }
);

const graduateProfileSchema = new mongoose.Schema(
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
    graduateTitle: {
      type: String,
      required: [true, 'Graduate title is required'],
      trim: true,
      maxlength: [200, 'Graduate title cannot exceed 200 characters'],
    },
    visionStatement: {
      type: String,
      required: [true, 'Vision statement is required'],
      maxlength: [2000, 'Vision statement cannot exceed 2000 characters'],
    },
    targetIndustries: [
      {
        type: String,
        trim: true,
      },
    ],
    targetRoles: [
      {
        type: String,
        trim: true,
      },
    ],
    requiredSkills: [skillSchema],
    coreCompetencies: [
      {
        name: { type: String, trim: true },
        description: { type: String, trim: true },
      },
    ],
    programOutcomes: [
      {
        code: { type: String, trim: true },
        description: { type: String, trim: true },
      },
    ],
    courseOutcomes: [
      {
        code: { type: String, trim: true },
        description: { type: String, trim: true },
      },
    ],
    industryAlignmentScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    aiGenerated: {
      type: Boolean,
      default: false,
    },
    aiModel: {
      type: String,
      default: 'gemini-pro',
    },
    rawAiResponse: {
      type: String,
      select: false,
    },
    status: {
      type: String,
      enum: ['draft', 'processing', 'completed', 'failed'],
      default: 'draft',
    },
    processingSteps: [
      {
        step: { type: Number },
        name: { type: String },
        status: { type: String, enum: ['pending', 'processing', 'completed', 'failed'] },
        completedAt: { type: Date },
        durationMs: { type: Number },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

graduateProfileSchema.index({ programId: 1 });
graduateProfileSchema.index({ createdBy: 1 });
graduateProfileSchema.index({ status: 1 });

module.exports = mongoose.model('GraduateProfile', graduateProfileSchema);
