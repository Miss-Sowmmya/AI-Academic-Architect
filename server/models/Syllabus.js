const mongoose = require('mongoose');

const unitSchema = new mongoose.Schema(
  {
    unitNumber: { type: Number, required: true },
    title: { type: String, required: true, trim: true },
    hours: { type: Number, default: 8 },
    topics: [
      {
        name: { type: String, trim: true },
        subtopics: [{ type: String, trim: true }],
        hours: { type: Number, default: 1 },
      },
    ],
    learningOutcomes: [{ type: String, trim: true }],
    references: [{ type: String, trim: true }],
  },
  { _id: false }
);

const syllabusSchema = new mongoose.Schema(
  {
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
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
    version: {
      type: String,
      default: '1.0',
    },
    totalHours: {
      lecture: { type: Number, default: 0 },
      tutorial: { type: Number, default: 0 },
      practical: { type: Number, default: 0 },
    },
    units: [unitSchema],
    textBooks: [
      {
        title: { type: String, trim: true },
        author: { type: String, trim: true },
        publisher: { type: String, trim: true },
        year: { type: Number },
        edition: { type: String, trim: true },
        isbn: { type: String, trim: true },
      },
    ],
    referenceBooks: [
      {
        title: { type: String, trim: true },
        author: { type: String, trim: true },
        publisher: { type: String, trim: true },
        year: { type: Number },
      },
    ],
    onlineResources: [
      {
        platform: { type: String, trim: true },
        url: { type: String, trim: true },
        description: { type: String, trim: true },
      },
    ],
    assessmentScheme: {
      internalMarks: { type: Number, default: 40 },
      externalMarks: { type: Number, default: 60 },
      components: [
        {
          name: { type: String, trim: true },
          marks: { type: Number },
          frequency: { type: String, trim: true },
        },
      ],
    },
    courseObjectives: [{ type: String, trim: true }],
    mappingWithProgramOutcomes: [
      {
        poCode: { type: String, trim: true },
        correlationLevel: { type: String, enum: ['H', 'M', 'L'] },
      },
    ],
    aiGenerated: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['draft', 'reviewed', 'approved', 'published'],
      default: 'draft',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

syllabusSchema.index({ subjectId: 1 });
syllabusSchema.index({ programId: 1 });

module.exports = mongoose.model('Syllabus', syllabusSchema);
