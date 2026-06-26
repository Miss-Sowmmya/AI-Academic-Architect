const mongoose = require('mongoose');

const programSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Program name is required'],
      trim: true,
      maxlength: [200, 'Program name cannot exceed 200 characters'],
    },
    shortName: {
      type: String,
      trim: true,
      maxlength: [20, 'Short name cannot exceed 20 characters'],
    },
    degree: {
      type: String,
      required: [true, 'Degree type is required'],
      enum: ['B.Tech', 'M.Tech', 'BCA', 'MCA', 'B.Sc', 'M.Sc', 'MBA', 'PhD', 'Diploma', 'Certificate'],
    },
    specialization: {
      type: String,
      trim: true,
      maxlength: [200, 'Specialization cannot exceed 200 characters'],
    },
    institution: {
      type: String,
      trim: true,
      required: [true, 'Institution is required'],
    },
    institutionType: {
      type: String,
      enum: ['Autonomous University', 'Affiliated College', 'Deemed University', 'IIT', 'NIT', 'Other'],
      default: 'Autonomous University',
    },
    duration: {
      years: { type: Number, required: true, min: 1, max: 6 },
      semesters: { type: Number, required: true, min: 2, max: 12 },
    },
    totalCredits: {
      type: Number,
      min: 0,
      default: 0,
    },
    creditsPerSemester: {
      type: Number,
      default: 24,
    },
    regulationYear: {
      type: String,
      trim: true,
    },
    affiliatingUniversity: {
      type: String,
      trim: true,
    },
    accreditation: {
      type: String,
      enum: ['NBA', 'NAAC', 'ABET', 'None', 'Pending'],
      default: 'None',
    },
    status: {
      type: String,
      enum: ['draft', 'active', 'archived', 'under_review'],
      default: 'draft',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    graduateProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GraduateProfile',
    },
    curriculumReport: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CurriculumReport',
    },
    tags: [{ type: String, trim: true }],
    description: {
      type: String,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

programSchema.index({ createdBy: 1 });
programSchema.index({ status: 1 });
programSchema.index({ degree: 1, specialization: 1 });

programSchema.virtual('fullName').get(function () {
  return `${this.degree} ${this.specialization || this.name}`;
});

module.exports = mongoose.model('Program', programSchema);
