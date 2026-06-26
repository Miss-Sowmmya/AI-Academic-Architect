const mongoose = require('mongoose');

const equipmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    model: { type: String, trim: true },
    quantity: { type: Number, default: 1 },
    functional: { type: Number, default: 1 },
    defective: { type: Number, default: 0 },
    underMaintenance: { type: Number, default: 0 },
    purchaseYear: { type: Number },
    specifications: { type: String, trim: true },
    isEssential: { type: Boolean, default: false },
  },
  { _id: false }
);

const labOccupancySchema = new mongoose.Schema(
  {
    timetableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Timetable' },
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    },
    period: { type: Number, min: 1, max: 10 },
    startTime: { type: String },
    endTime: { type: String },
    duration: { type: Number, default: 3 },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
    subjectName: { type: String, trim: true },
    subjectCode: { type: String, trim: true },
    facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty' },
    facultyName: { type: String, trim: true },
    programId: { type: mongoose.Schema.Types.ObjectId, ref: 'Program' },
    semester: { type: Number },
    section: { type: String, trim: true },
    batchNumber: { type: Number, default: 1 },
    studentCount: { type: Number, default: 0 },
  },
  { _id: false }
);

const laboratorySchema = new mongoose.Schema(
  {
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

    name: {
      type: String,
      required: [true, 'Lab name is required'],
      trim: true,
      maxlength: [200, 'Lab name cannot exceed 200 characters'],
    },
    labCode: { type: String, trim: true, uppercase: true },
    block: { type: String, trim: true },
    floor: { type: Number, default: 0 },
    roomNumber: { type: String, trim: true },

    type: {
      type: String,
      required: [true, 'Lab type is required'],
      enum: [
        'computer_lab', 'networking_lab', 'electronics_lab', 'physics_lab',
        'chemistry_lab', 'ai_ml_lab', 'iot_lab', 'cyber_security_lab',
        'cloud_lab', 'robotics_lab', 'project_lab', 'research_lab', 'other',
      ],
      default: 'computer_lab',
    },
    specialization: { type: String, trim: true },
    description: { type: String, trim: true },

    // Capacity
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
    },
    systemsCount: { type: Number, default: 0 },
    seatingPerBatch: { type: Number },
    batchesPerSession: { type: Number, default: 1 },

    // Equipment
    equipment: [equipmentSchema],
    software: [
      {
        name: { type: String, trim: true },
        version: { type: String, trim: true },
        licenseType: { type: String, enum: ['open_source', 'licensed', 'trial', 'cloud'] },
        licenseCount: { type: Number },
        expiryDate: { type: Date },
      },
    ],

    // Infrastructure
    infrastructure: {
      internetSpeed: { type: String, trim: true },
      networkType: { type: String, trim: true },
      os: [{ type: String, trim: true }],
      serverConfig: { type: String, trim: true },
      ac: { type: Boolean, default: false },
      ups: { type: Boolean, default: true },
      projector: { type: Boolean, default: false },
      smartBoard: { type: Boolean, default: false },
      cctv: { type: Boolean, default: false },
    },

    // Subjects that use this lab
    associatedSubjects: [
      {
        subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
        subjectCode: { type: String, trim: true },
        subjectName: { type: String, trim: true },
      },
    ],

    // Availability & Occupancy
    workingDays: {
      type: [String],
      default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    },
    labSessions: {
      periodsPerSession: { type: Number, default: 3 },
      sessionsPerDay: { type: Number, default: 2 },
    },
    currentOccupancy: [labOccupancySchema],
    utilizationPercent: { type: Number, min: 0, max: 100, default: 0 },

    // Lab-in-charge
    labInChargeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty' },
    labInChargeName: { type: String, trim: true },
    labAssistant: { type: String, trim: true },

    maintenanceSchedule: [
      {
        date: { type: Date },
        description: { type: String, trim: true },
        status: { type: String, enum: ['scheduled', 'in_progress', 'completed'] },
        performedBy: { type: String, trim: true },
      },
    ],

    status: {
      type: String,
      enum: ['operational', 'under_maintenance', 'closed', 'upgrading'],
      default: 'operational',
    },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

laboratorySchema.index({ departmentId: 1 });
laboratorySchema.index({ type: 1 });
laboratorySchema.index({ status: 1 });

laboratorySchema.virtual('functionalEquipmentCount').get(function () {
  return this.equipment.reduce((sum, e) => sum + (e.functional || 0), 0);
});

module.exports = mongoose.model('Laboratory', laboratorySchema);
