const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Identity
    name: {
      type: String,
      required: [true, 'Department name is required'],
      trim: true,
      maxlength: [200, 'Department name cannot exceed 200 characters'],
    },
    shortName: {
      type: String,
      required: [true, 'Short name is required'],
      trim: true,
      uppercase: true,
      maxlength: [20, 'Short name cannot exceed 20 characters'],
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [10, 'Code cannot exceed 10 characters'],
    },
    institution: {
      type: String,
      required: [true, 'Institution is required'],
      trim: true,
    },
    establishedYear: { type: Number },
    vision: { type: String, maxlength: [2000] },
    mission: { type: String, maxlength: [2000] },

    // Head of Department
    hodId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty',
      default: null,
    },
    hodName: { type: String, trim: true },

    // Programs
    programs: [
      {
        programId: { type: mongoose.Schema.Types.ObjectId, ref: 'Program' },
        programName: { type: String, trim: true },
        degree: { type: String, trim: true },
        isActive: { type: Boolean, default: true },
      },
    ],

    // Faculty
    facultyIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Faculty',
      },
    ],
    facultyCount: {
      total: { type: Number, default: 0 },
      professors: { type: Number, default: 0 },
      associateProfessors: { type: Number, default: 0 },
      assistantProfessors: { type: Number, default: 0 },
      lecturers: { type: Number, default: 0 },
      visiting: { type: Number, default: 0 },
    },

    // Students
    studentCount: {
      total: { type: Number, default: 0 },
      active: { type: Number, default: 0 },
      perSemester: [
        {
          semester: { type: Number },
          count: { type: Number },
          sections: { type: Number },
        },
      ],
    },

    // Infrastructure
    classrooms: [
      {
        classroomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom' },
        roomNumber: { type: String, trim: true },
        type: { type: String, enum: ['lecture', 'seminar', 'conference'] },
        capacity: { type: Number },
        isActive: { type: Boolean, default: true },
      },
    ],
    laboratories: [
      {
        labId: { type: mongoose.Schema.Types.ObjectId, ref: 'Laboratory' },
        labName: { type: String, trim: true },
        type: { type: String, trim: true },
        capacity: { type: Number },
        isActive: { type: Boolean, default: true },
      },
    ],

    // Metrics
    metrics: {
      curriculumHealthScore: { type: Number, min: 0, max: 100, default: 0 },
      industryAlignmentScore: { type: Number, min: 0, max: 100, default: 0 },
      facultyUtilizationScore: { type: Number, min: 0, max: 100, default: 0 },
      studentPerformanceIndex: { type: Number, min: 0, max: 10, default: 0 },
      placementRate: { type: Number, min: 0, max: 100, default: 0 },
      publicationsCount: { type: Number, default: 0 },
    },

    // Accreditation
    accreditation: {
      body: { type: String, enum: ['NBA', 'NAAC', 'ABET', 'None', 'Pending'], default: 'None' },
      grade: { type: String, trim: true },
      validUntil: { type: Date },
    },

    status: {
      type: String,
      enum: ['active', 'inactive', 'merged', 'dissolved'],
      default: 'active',
    },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
departmentSchema.index({ createdBy: 1 });
departmentSchema.index({ shortName: 1 });
departmentSchema.index({ institution: 1 });
departmentSchema.index({ status: 1 });

// Virtual: total classrooms + labs
departmentSchema.virtual('totalRooms').get(function () {
  return (this.classrooms?.length || 0) + (this.laboratories?.length || 0);
});

module.exports = mongoose.model('Department', departmentSchema);
