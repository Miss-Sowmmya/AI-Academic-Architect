const mongoose = require('mongoose');

const occupancySlotSchema = new mongoose.Schema(
  {
    timetableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Timetable' },
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    },
    period: { type: Number, min: 1, max: 10 },
    startTime: { type: String },
    endTime: { type: String },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
    subjectName: { type: String, trim: true },
    facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty' },
    facultyName: { type: String, trim: true },
    programId: { type: mongoose.Schema.Types.ObjectId, ref: 'Program' },
    section: { type: String, trim: true },
    semester: { type: Number },
    studentCount: { type: Number, default: 0 },
  },
  { _id: false }
);

const classroomSchema = new mongoose.Schema(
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

    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      trim: true,
    },
    block: { type: String, trim: true },
    floor: { type: Number, default: 0 },
    building: { type: String, trim: true },

    type: {
      type: String,
      enum: ['lecture_hall', 'seminar_hall', 'tutorial_room', 'conference_room', 'smart_classroom'],
      default: 'lecture_hall',
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
    },
    examCapacity: { type: Number },

    // Facilities
    facilities: {
      projector: { type: Boolean, default: false },
      smartBoard: { type: Boolean, default: false },
      ac: { type: Boolean, default: false },
      wifi: { type: Boolean, default: false },
      computer: { type: Boolean, default: false },
      soundSystem: { type: Boolean, default: false },
      cctv: { type: Boolean, default: false },
      podium: { type: Boolean, default: false },
    },

    // Availability
    workingDays: {
      type: [String],
      default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    },
    periodsPerDay: { type: Number, default: 7 },
    availability: [
      {
        day: { type: String },
        period: { type: Number },
        isAvailable: { type: Boolean, default: true },
        reason: { type: String, trim: true },
      },
    ],

    // Occupancy
    currentOccupancy: [occupancySlotSchema],
    utilizationPercent: { type: Number, min: 0, max: 100, default: 0 },

    maintenanceSchedule: [
      {
        date: { type: Date },
        description: { type: String, trim: true },
        duration: { type: Number },
        status: { type: String, enum: ['scheduled', 'in_progress', 'completed'] },
      },
    ],

    status: {
      type: String,
      enum: ['available', 'occupied', 'maintenance', 'closed'],
      default: 'available',
    },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

classroomSchema.index({ departmentId: 1 });
classroomSchema.index({ roomNumber: 1 });
classroomSchema.index({ type: 1 });
classroomSchema.index({ status: 1 });

classroomSchema.virtual('totalSlots').get(function () {
  return (this.workingDays?.length || 5) * (this.periodsPerDay || 7);
});

module.exports = mongoose.model('Classroom', classroomSchema);
