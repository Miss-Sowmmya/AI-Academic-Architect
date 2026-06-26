const mongoose = require('mongoose');

const availabilitySlotSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      required: true,
    },
    period: { type: Number, required: true, min: 1, max: 10 },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    isAvailable: { type: Boolean, default: true },
    isPreferred: { type: Boolean, default: false },
    reason: { type: String, trim: true },
  },
  { _id: false }
);

const assignedSubjectSchema = new mongoose.Schema(
  {
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
    subjectCode: { type: String, trim: true },
    subjectName: { type: String, trim: true },
    semester: { type: Number },
    section: { type: String, trim: true },
    programId: { type: mongoose.Schema.Types.ObjectId, ref: 'Program' },
    hoursPerWeek: { type: Number, default: 3 },
    type: { type: String, enum: ['theory', 'practical', 'tutorial'] },
    academicYear: { type: String, trim: true },
    isCurrent: { type: Boolean, default: true },
  },
  { _id: false }
);

const facultySchema = new mongoose.Schema(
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
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Personal Info
    name: {
      type: String,
      required: [true, 'Faculty name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    employeeId: {
      type: String,
      required: [true, 'Employee ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    phone: { type: String, trim: true },
    gender: { type: String, enum: ['male', 'female', 'other'] },

    // Academic Info
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
    },
    designation: {
      type: String,
      required: [true, 'Designation is required'],
      enum: [
        'Professor', 'Associate Professor', 'Assistant Professor',
        'Senior Lecturer', 'Lecturer', 'Visiting Faculty',
        'Adjunct Faculty', 'Industry Expert', 'Research Scholar',
      ],
      default: 'Assistant Professor',
    },
    specialization: [
      {
        type: String,
        trim: true,
      },
    ],
    expertise: [
      {
        domain: { type: String, trim: true },
        proficiencyLevel: { type: String, enum: ['beginner', 'intermediate', 'advanced', 'expert'] },
        yearsOfExperience: { type: Number },
      },
    ],
    qualifications: [
      {
        degree: { type: String, trim: true },
        specialization: { type: String, trim: true },
        institution: { type: String, trim: true },
        year: { type: Number },
      },
    ],
    experienceYears: {
      total: { type: Number, default: 0 },
      teaching: { type: Number, default: 0 },
      industry: { type: Number, default: 0 },
      research: { type: Number, default: 0 },
    },
    joiningDate: { type: Date },

    // Workload
    assignedSubjects: [assignedSubjectSchema],
    maxWeeklyHours: {
      type: Number,
      default: 18,
      min: 0,
      max: 40,
    },
    currentWeeklyHours: {
      type: Number,
      default: 0,
    },
    weeklyLoadBreakdown: {
      theory: { type: Number, default: 0 },
      practical: { type: Number, default: 0 },
      tutorial: { type: Number, default: 0 },
    },
    utilizationPercent: {
      type: Number,
      min: 0,
      max: 200,
      default: 0,
    },

    // Availability
    availability: [availabilitySlotSchema],
    preferredDays: [
      {
        type: String,
        enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      },
    ],
    preferredTimeSlots: [
      {
        type: String,
        enum: ['morning', 'afternoon', 'evening'],
      },
    ],
    leaveConstraints: [
      {
        date: { type: Date },
        reason: { type: String, trim: true },
      },
    ],

    // Research & Publications
    researchAreas: [{ type: String, trim: true }],
    publications: { type: Number, default: 0 },
    hIndex: { type: Number, default: 0 },

    // Status
    status: {
      type: String,
      enum: ['active', 'inactive', 'on_leave', 'retired', 'resigned'],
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
facultySchema.index({ departmentId: 1 });
facultySchema.index({ designation: 1 });
facultySchema.index({ status: 1 });

// Virtuals
facultySchema.virtual('initials').get(function () {
  return this.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
});

facultySchema.virtual('isOverloaded').get(function () {
  return this.currentWeeklyHours > this.maxWeeklyHours;
});

facultySchema.virtual('isUnderutilized').get(function () {
  return this.utilizationPercent < 50;
});

// Pre-save: recalculate current load
facultySchema.pre('save', function (next) {
  if (this.isModified('assignedSubjects')) {
    const current = this.assignedSubjects.filter((s) => s.isCurrent);
    const theory = current.filter((s) => s.type === 'theory').reduce((sum, s) => sum + (s.hoursPerWeek || 0), 0);
    const practical = current.filter((s) => s.type === 'practical').reduce((sum, s) => sum + (s.hoursPerWeek || 0), 0);
    const tutorial = current.filter((s) => s.type === 'tutorial').reduce((sum, s) => sum + (s.hoursPerWeek || 0), 0);
    this.weeklyLoadBreakdown = { theory, practical, tutorial };
    this.currentWeeklyHours = theory + practical + tutorial;
    this.utilizationPercent = this.maxWeeklyHours > 0
      ? Math.round((this.currentWeeklyHours / this.maxWeeklyHours) * 100)
      : 0;
  }
  next();
});

module.exports = mongoose.model('Faculty', facultySchema);
