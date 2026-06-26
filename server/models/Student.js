const mongoose = require('mongoose');

const academicRecordSchema = new mongoose.Schema(
  {
    semester: { type: Number, min: 1, max: 12 },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
    subjectCode: { type: String, trim: true },
    subjectName: { type: String, trim: true },
    credits: { type: Number },
    internalMarks: { type: Number, min: 0, max: 100 },
    externalMarks: { type: Number, min: 0, max: 100 },
    totalMarks: { type: Number, min: 0, max: 100 },
    grade: { type: String, enum: ['O', 'A+', 'A', 'B+', 'B', 'C', 'D', 'F', 'Ab', 'W'] },
    gradePoints: { type: Number, min: 0, max: 10 },
    result: { type: String, enum: ['pass', 'fail', 'absent', 'withheld', 'pending'], default: 'pending' },
    attempt: { type: Number, default: 1 },
  },
  { _id: false }
);

const skillProfileSchema = new mongoose.Schema(
  {
    skillName: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['technical', 'soft', 'domain', 'tool', 'language', 'framework'],
      default: 'technical',
    },
    proficiencyLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert'],
      default: 'beginner',
    },
    selfRating: { type: Number, min: 1, max: 5 },
    verifiedBy: { type: String, trim: true },
    acquiredFrom: {
      type: String,
      enum: ['curriculum', 'self_study', 'project', 'internship', 'certification', 'workshop'],
      default: 'curriculum',
    },
    certificationUrl: { type: String, trim: true },
  },
  { _id: false }
);

const studentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required'],
    },
    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Program',
      required: [true, 'Program is required'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Personal Info
    name: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    registerNumber: {
      type: String,
      required: [true, 'Register number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [30, 'Register number cannot exceed 30 characters'],
    },
    rollNumber: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    phone: { type: String, trim: true },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say'] },
    bloodGroup: { type: String, trim: true },

    // Academic Info
    department: {
      type: String,
      required: [true, 'Department name is required'],
      trim: true,
    },
    program: {
      type: String,
      required: [true, 'Program name is required'],
      trim: true,
    },
    degree: {
      type: String,
      enum: ['B.Tech', 'M.Tech', 'BCA', 'MCA', 'B.Sc', 'M.Sc', 'MBA', 'PhD', 'Diploma'],
      default: 'B.Tech',
    },
    batchYear: {
      type: Number,
      required: [true, 'Batch year is required'],
    },
    currentSemester: {
      type: Number,
      required: [true, 'Current semester is required'],
      min: 1,
      max: 12,
    },
    section: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'A',
    },
    admissionType: {
      type: String,
      enum: ['regular', 'lateral', 'transfer', 'foreign'],
      default: 'regular',
    },
    admissionDate: { type: Date },
    expectedGraduationYear: { type: Number },

    // Academic Performance
    academicRecords: [academicRecordSchema],
    cgpa: { type: Number, min: 0, max: 10, default: 0 },
    sgpa: [
      {
        semester: { type: Number },
        gpa: { type: Number, min: 0, max: 10 },
        credits: { type: Number },
        creditsEarned: { type: Number },
      },
    ],
    totalCreditsEarned: { type: Number, default: 0 },
    totalCreditsRequired: { type: Number, default: 0 },
    backlogs: { type: Number, default: 0 },
    activeBacklogs: { type: Number, default: 0 },

    // Current & Completed Subjects
    currentSubjects: [
      {
        subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
        subjectCode: { type: String, trim: true },
        subjectName: { type: String, trim: true },
        credits: { type: Number },
        facultyName: { type: String, trim: true },
        attendance: { type: Number, min: 0, max: 100, default: 0 },
      },
    ],
    completedSubjects: [
      {
        subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
        subjectCode: { type: String, trim: true },
        subjectName: { type: String, trim: true },
        semester: { type: Number },
        grade: { type: String },
        gradePoints: { type: Number },
        credits: { type: Number },
      },
    ],

    // Skill Profile
    skillProfile: [skillProfileSchema],
    skillGaps: [
      {
        skillName: { type: String, trim: true },
        priority: { type: String, enum: ['critical', 'high', 'medium', 'low'] },
        recommendation: { type: String, trim: true },
      },
    ],

    // Status
    status: {
      type: String,
      enum: ['active', 'inactive', 'graduated', 'detained', 'transferred', 'dropped'],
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
studentSchema.index({ departmentId: 1, currentSemester: 1 });
studentSchema.index({ programId: 1, section: 1 });
studentSchema.index({ batchYear: 1 });
studentSchema.index({ status: 1 });

// Virtuals
studentSchema.virtual('completionPercent').get(function () {
  if (!this.totalCreditsRequired) return 0;
  return Math.round((this.totalCreditsEarned / this.totalCreditsRequired) * 100);
});

studentSchema.virtual('initials').get(function () {
  return this.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
});

// Pre-save: recalculate CGPA
studentSchema.pre('save', function (next) {
  if (this.isModified('academicRecords')) {
    const passedRecords = this.academicRecords.filter(
      (r) => r.result === 'pass' && r.gradePoints !== undefined
    );
    if (passedRecords.length > 0) {
      const totalPoints = passedRecords.reduce(
        (sum, r) => sum + (r.gradePoints * r.credits || 0), 0
      );
      const totalCredits = passedRecords.reduce((sum, r) => sum + (r.credits || 0), 0);
      this.cgpa = totalCredits > 0 ? Math.round((totalPoints / totalCredits) * 100) / 100 : 0;
      this.totalCreditsEarned = totalCredits;
    }
    this.backlogs = this.academicRecords.filter((r) => r.result === 'fail').length;
    this.activeBacklogs = this.academicRecords.filter(
      (r) => r.result === 'fail' && r.attempt === 1
    ).length;
  }
  next();
});

module.exports = mongoose.model('Student', studentSchema);
