'use strict';

/**
 * ConflictDetectionService
 * Detects all scheduling and workload conflicts across faculty,
 * students, classrooms, and laboratories.
 */

const CONFLICT_TYPES = {
  FACULTY_OVERLAP: 'faculty_overlap',
  STUDENT_OVERLAP: 'student_overlap',
  CLASSROOM_OVERLAP: 'classroom_overlap',
  LAB_OVERLAP: 'lab_overlap',
  FACULTY_OVERLOAD: 'faculty_overload',
  FACULTY_UNDERUTILIZED: 'faculty_underutilized',
  ROOM_CAPACITY: 'room_capacity_exceeded',
  PREREQUISITE_VIOLATED: 'prerequisite_violated',
  LAB_BATCH_OVERFLOW: 'lab_batch_overflow',
};

const SEVERITY = {
  HARD: 'hard',
  SOFT: 'soft',
  WARNING: 'warning',
};

/**
 * Build a slot key for quick lookup
 * @param {string} day
 * @param {number} period
 * @returns {string}
 */
const slotKey = (day, period) => `${day}__P${period}`;

/**
 * Detect faculty scheduling conflicts
 * @param {Array} schedule - Array of timetable slot objects
 * @returns {Array} conflicts
 */
const detectFacultyOverlap = (schedule) => {
  const conflicts = [];
  const facultyMap = {};

  for (const slot of schedule) {
    if (!slot.facultyId || slot.isBreak || slot.isFree) continue;
    const key = `${slot.facultyId.toString()}__${slotKey(slot.day, slot.period)}`;
    if (!facultyMap[key]) {
      facultyMap[key] = [];
    }
    facultyMap[key].push(slot);
  }

  for (const [key, slots] of Object.entries(facultyMap)) {
    if (slots.length > 1) {
      conflicts.push({
        type: CONFLICT_TYPES.FACULTY_OVERLAP,
        severity: SEVERITY.HARD,
        message: `Faculty "${slots[0].facultyName}" is assigned to ${slots.length} classes simultaneously on ${slots[0].day}, Period ${slots[0].period}.`,
        affectedSlots: slots.map((s) => ({
          day: s.day,
          period: s.period,
          startTime: s.startTime,
          endTime: s.endTime,
          subjectName: s.subjectName,
          section: s.section,
        })),
        facultyId: slots[0].facultyId,
        facultyName: slots[0].facultyName,
        day: slots[0].day,
        period: slots[0].period,
        resolution: `Remove one of the assignments for ${slots[0].facultyName} at this timeslot or assign an alternate faculty member.`,
      });
    }
  }

  return conflicts;
};

/**
 * Detect student (section) scheduling conflicts
 * @param {Array} schedule
 * @returns {Array} conflicts
 */
const detectStudentOverlap = (schedule) => {
  const conflicts = [];
  const sectionMap = {};

  for (const slot of schedule) {
    if (!slot.section || slot.isBreak || slot.isFree) continue;
    const key = `${slot.section}__${slotKey(slot.day, slot.period)}`;
    if (!sectionMap[key]) {
      sectionMap[key] = [];
    }
    sectionMap[key].push(slot);
  }

  for (const [, slots] of Object.entries(sectionMap)) {
    if (slots.length > 1) {
      conflicts.push({
        type: CONFLICT_TYPES.STUDENT_OVERLAP,
        severity: SEVERITY.HARD,
        message: `Section "${slots[0].section}" has ${slots.length} subjects scheduled simultaneously on ${slots[0].day}, Period ${slots[0].period}.`,
        affectedSlots: slots.map((s) => ({
          day: s.day,
          period: s.period,
          subjectName: s.subjectName,
          facultyName: s.facultyName,
        })),
        section: slots[0].section,
        day: slots[0].day,
        period: slots[0].period,
        resolution: `Reschedule one of the subjects for Section ${slots[0].section} at ${slots[0].day} Period ${slots[0].period}.`,
      });
    }
  }

  return conflicts;
};

/**
 * Detect classroom double-booking
 * @param {Array} schedule
 * @returns {Array} conflicts
 */
const detectClassroomOverlap = (schedule) => {
  const conflicts = [];
  const roomMap = {};

  for (const slot of schedule) {
    if (!slot.room || slot.isBreak || slot.isFree) continue;
    const key = `${slot.room}__${slotKey(slot.day, slot.period)}`;
    if (!roomMap[key]) {
      roomMap[key] = [];
    }
    roomMap[key].push(slot);
  }

  for (const [, slots] of Object.entries(roomMap)) {
    if (slots.length > 1) {
      conflicts.push({
        type: CONFLICT_TYPES.CLASSROOM_OVERLAP,
        severity: SEVERITY.HARD,
        message: `Room "${slots[0].room}" is double-booked on ${slots[0].day}, Period ${slots[0].period}.`,
        affectedSlots: slots.map((s) => ({
          day: s.day,
          period: s.period,
          subjectName: s.subjectName,
          section: s.section,
          facultyName: s.facultyName,
        })),
        room: slots[0].room,
        day: slots[0].day,
        period: slots[0].period,
        resolution: `Assign one of the classes to an alternate available room.`,
      });
    }
  }

  return conflicts;
};

/**
 * Detect laboratory double-booking
 * @param {Array} labOccupancy - Array of lab slot objects { labName, day, period, ... }
 * @returns {Array} conflicts
 */
const detectLabOverlap = (labOccupancy) => {
  const conflicts = [];
  const labMap = {};

  for (const slot of labOccupancy) {
    if (!slot.labName) continue;
    const key = `${slot.labName}__${slotKey(slot.day, slot.period)}`;
    if (!labMap[key]) labMap[key] = [];
    labMap[key].push(slot);
  }

  for (const [, slots] of Object.entries(labMap)) {
    if (slots.length > 1) {
      conflicts.push({
        type: CONFLICT_TYPES.LAB_OVERLAP,
        severity: SEVERITY.HARD,
        message: `Lab "${slots[0].labName}" is double-booked on ${slots[0].day}, Period ${slots[0].period}.`,
        affectedSlots: slots.map((s) => ({
          day: s.day,
          period: s.period,
          subjectName: s.subjectName,
          section: s.section,
          batchNumber: s.batchNumber,
        })),
        labName: slots[0].labName,
        day: slots[0].day,
        period: slots[0].period,
        resolution: `Move one lab session to a different time or split into sub-batches using another lab.`,
      });
    }
  }

  return conflicts;
};

/**
 * Detect faculty workload issues
 * @param {Array} facultyList - Array of faculty documents
 * @returns {Array} conflicts
 */
const detectWorkloadConflicts = (facultyList) => {
  const conflicts = [];

  for (const faculty of facultyList) {
    const current = faculty.currentWeeklyHours || 0;
    const max = faculty.maxWeeklyHours || 18;
    const utilization = (current / max) * 100;

    if (current > max) {
      conflicts.push({
        type: CONFLICT_TYPES.FACULTY_OVERLOAD,
        severity: SEVERITY.SOFT,
        message: `Faculty "${faculty.name}" is overloaded: ${current} hrs/week assigned vs ${max} hrs/week maximum (${Math.round(utilization)}% utilization).`,
        facultyId: faculty._id,
        facultyName: faculty.name,
        designation: faculty.designation,
        currentHours: current,
        maxHours: max,
        utilizationPercent: Math.round(utilization),
        resolution: `Reduce assigned load by ${current - max} hours or increase the maximum allowed hours for this faculty member.`,
      });
    } else if (utilization < 50 && current > 0) {
      conflicts.push({
        type: CONFLICT_TYPES.FACULTY_UNDERUTILIZED,
        severity: SEVERITY.WARNING,
        message: `Faculty "${faculty.name}" is underutilized: only ${current} hrs/week assigned (${Math.round(utilization)}% of capacity).`,
        facultyId: faculty._id,
        facultyName: faculty.name,
        designation: faculty.designation,
        currentHours: current,
        maxHours: max,
        utilizationPercent: Math.round(utilization),
        resolution: `Assign additional subjects or activities to utilize this faculty member's available capacity.`,
      });
    }
  }

  return conflicts;
};

/**
 * Detect prerequisite violations
 * @param {Array} subjects - Array of subject documents with prerequisites
 * @returns {Array} conflicts
 */
const detectPrerequisiteViolations = (subjects) => {
  const conflicts = [];
  const semesterMap = {};

  for (const subject of subjects) {
    semesterMap[subject._id.toString()] = subject.semester;
  }

  for (const subject of subjects) {
    for (const prereq of subject.prerequisites || []) {
      const prereqSemester = semesterMap[prereq.subjectId?.toString()];
      if (prereqSemester !== undefined && prereqSemester >= subject.semester) {
        conflicts.push({
          type: CONFLICT_TYPES.PREREQUISITE_VIOLATED,
          severity: SEVERITY.HARD,
          message: `Prerequisite violation: "${prereq.subjectName}" (Sem ${prereqSemester}) must come BEFORE "${subject.name}" (Sem ${subject.semester}).`,
          subjectId: subject._id,
          subjectName: subject.name,
          subjectSemester: subject.semester,
          prerequisiteId: prereq.subjectId,
          prerequisiteName: prereq.subjectName,
          prerequisiteSemester: prereqSemester,
          resolution: `Move "${prereq.subjectName}" to an earlier semester or move "${subject.name}" to a later semester.`,
        });
      }
    }
  }

  return conflicts;
};

/**
 * Detect room capacity violations
 * @param {Array} schedule
 * @param {Object} roomCapacityMap - { roomNumber: capacity }
 * @param {Object} sectionStrengthMap - { section: studentCount }
 * @returns {Array} conflicts
 */
const detectCapacityViolations = (schedule, roomCapacityMap, sectionStrengthMap) => {
  const conflicts = [];

  for (const slot of schedule) {
    if (!slot.room || !slot.section || slot.isBreak || slot.isFree) continue;
    const roomCap = roomCapacityMap[slot.room];
    const studentCount = sectionStrengthMap[slot.section];

    if (roomCap !== undefined && studentCount !== undefined && studentCount > roomCap) {
      conflicts.push({
        type: CONFLICT_TYPES.ROOM_CAPACITY,
        severity: SEVERITY.SOFT,
        message: `Room "${slot.room}" (capacity: ${roomCap}) is assigned to Section "${slot.section}" with ${studentCount} students.`,
        room: slot.room,
        roomCapacity: roomCap,
        section: slot.section,
        studentCount,
        day: slot.day,
        period: slot.period,
        subjectName: slot.subjectName,
        resolution: `Move this class to a larger room or split the section into smaller batches.`,
      });
    }
  }

  return conflicts;
};

/**
 * Master conflict detection — runs all checks
 * @param {Object} params
 * @returns {Object} Full conflict report
 */
const detectAllConflicts = ({
  schedule = [],
  labOccupancy = [],
  facultyList = [],
  subjects = [],
  roomCapacityMap = {},
  sectionStrengthMap = {},
}) => {
  const facultyOverlaps = detectFacultyOverlap(schedule);
  const studentOverlaps = detectStudentOverlap(schedule);
  const classroomOverlaps = detectClassroomOverlap(schedule);
  const labOverlaps = detectLabOverlap(labOccupancy);
  const workloadConflicts = detectWorkloadConflicts(facultyList);
  const prerequisiteViolations = detectPrerequisiteViolations(subjects);
  const capacityViolations = detectCapacityViolations(schedule, roomCapacityMap, sectionStrengthMap);

  const allConflicts = [
    ...facultyOverlaps,
    ...studentOverlaps,
    ...classroomOverlaps,
    ...labOverlaps,
    ...workloadConflicts,
    ...prerequisiteViolations,
    ...capacityViolations,
  ];

  const hardConflicts = allConflicts.filter((c) => c.severity === SEVERITY.HARD);
  const softConflicts = allConflicts.filter((c) => c.severity === SEVERITY.SOFT);
  const warnings = allConflicts.filter((c) => c.severity === SEVERITY.WARNING);

  const conflictScore = Math.max(
    0,
    100 - hardConflicts.length * 15 - softConflicts.length * 5 - warnings.length * 2
  );

  return {
    summary: {
      totalConflicts: allConflicts.length,
      hardConflicts: hardConflicts.length,
      softConflicts: softConflicts.length,
      warnings: warnings.length,
      conflictScore,
      isValid: hardConflicts.length === 0,
      checkedAt: new Date().toISOString(),
    },
    breakdown: {
      facultyOverlaps: facultyOverlaps.length,
      studentOverlaps: studentOverlaps.length,
      classroomOverlaps: classroomOverlaps.length,
      labOverlaps: labOverlaps.length,
      workloadConflicts: workloadConflicts.length,
      prerequisiteViolations: prerequisiteViolations.length,
      capacityViolations: capacityViolations.length,
    },
    conflicts: {
      hard: hardConflicts,
      soft: softConflicts,
      warnings,
    },
    allConflicts,
  };
};

module.exports = {
  detectAllConflicts,
  detectFacultyOverlap,
  detectStudentOverlap,
  detectClassroomOverlap,
  detectLabOverlap,
  detectWorkloadConflicts,
  detectPrerequisiteViolations,
  detectCapacityViolations,
  CONFLICT_TYPES,
  SEVERITY,
};
