const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      required: true,
    },
    period: { type: Number, required: true, min: 1, max: 10 },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
    subjectName: { type: String, trim: true },
    subjectCode: { type: String, trim: true },
    subjectType: { type: String, enum: ['theory', 'practical', 'tutorial', 'free', 'break'] },
    facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    facultyName: { type: String, trim: true },
    room: { type: String, trim: true },
    isBreak: { type: Boolean, default: false },
    isFree: { type: Boolean, default: false },
  },
  { _id: false }
);

const timetableSchema = new mongoose.Schema(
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
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    academicYear: {
      type: String,
      trim: true,
    },
    section: {
      type: String,
      trim: true,
      default: 'A',
    },
    workingDays: {
      type: [String],
      default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    },
    periodsPerDay: {
      type: Number,
      default: 7,
    },
    timeSlots: [
      {
        period: { type: Number },
        startTime: { type: String },
        endTime: { type: String },
        isBreak: { type: Boolean, default: false },
      },
    ],
    schedule: [slotSchema],
    conflicts: [
      {
        type: { type: String, enum: ['faculty', 'room', 'subject', 'time'] },
        description: { type: String, trim: true },
        slots: [
          {
            day: { type: String },
            period: { type: Number },
          },
        ],
        resolved: { type: Boolean, default: false },
      },
    ],
    optimizationScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    aiInsights: [
      {
        type: { type: String, trim: true },
        message: { type: String, trim: true },
        priority: { type: String, enum: ['info', 'warning', 'success'] },
      },
    ],
    aiGenerated: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['draft', 'optimized', 'approved', 'published'],
      default: 'draft',
    },
    version: { type: String, default: '1.0' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

timetableSchema.index({ programId: 1, semester: 1 });

module.exports = mongoose.model('Timetable', timetableSchema);
