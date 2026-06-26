const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema(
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
    code: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [20, 'Subject code cannot exceed 20 characters'],
    },
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      maxlength: [200, 'Subject name cannot exceed 200 characters'],
    },
    shortName: {
      type: String,
      trim: true,
      maxlength: [50, 'Short name cannot exceed 50 characters'],
    },
    semester: {
      type: Number,
      required: [true, 'Semester is required'],
      min: 1,
      max: 12,
    },
    credits: {
      type: Number,
      required: [true, 'Credits are required'],
      min: 0,
      max: 10,
    },
    creditBreakdown: {
      lecture: { type: Number, default: 0 },
      tutorial: { type: Number, default: 0 },
      practical: { type: Number, default: 0 },
    },
    hoursPerWeek: {
      type: Number,
      default: 3,
    },
    type: {
      type: String,
      enum: ['core', 'elective', 'lab', 'project', 'seminar', 'audit'],
      default: 'core',
    },
    category: {
      type: String,
      enum: ['theory', 'practical', 'theory_practical', 'project', 'seminar'],
      default: 'theory',
    },
    domain: {
      type: String,
      enum: [
        'AI/ML', 'Software Engineering', 'Mathematics', 'Data Science',
        'Cloud/DevOps', 'Security', 'Networks', 'Database', 'Foundation',
        'Human Sciences', 'Management', 'Research', 'Other',
      ],
      default: 'Foundation',
    },
    prerequisites: [
      {
        subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
        subjectName: { type: String, trim: true },
      },
    ],
    corequisites: [
      {
        subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
        subjectName: { type: String, trim: true },
      },
    ],
    skills: [
      {
        name: { type: String, trim: true },
        level: { type: String, enum: ['introduce', 'develop', 'master'] },
      },
    ],
    industryDemand: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    learningOutcomes: [
      {
        code: { type: String, trim: true },
        description: { type: String, trim: true },
        bloomsLevel: {
          type: String,
          enum: ['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create'],
        },
      },
    ],
    assessmentPattern: {
      continuous: { type: Number, default: 40 },
      endSemester: { type: Number, default: 60 },
    },
    facultyAssigned: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    facultyName: {
      type: String,
      trim: true,
    },
    aiGenerated: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

subjectSchema.index({ programId: 1, semester: 1 });
subjectSchema.index({ programId: 1, code: 1 });
subjectSchema.index({ domain: 1 });

module.exports = mongoose.model('Subject', subjectSchema);
