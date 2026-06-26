'use strict';

/**
 * TimetableValidationService
 * Fine-grained validation of schedule constraints across faculty, classrooms, labs, and students.
 */

const HARD_CONSTRAINT = 'hard';
const SOFT_CONSTRAINT = 'soft';
const WARNING = 'warning';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const key = (...parts) => parts.join('::');

const getNonBreakSlots = (schedule) => (schedule || []).filter((s) => !s.isBreak && !s.isFree);

// ─── Faculty Conflict Validation ─────────────────────────────────────────────

const validateFacultyConflicts = (schedule) => {
  const violations = [];
  const slots = getNonBreakSlots(schedule);
  const seen = {};

  for (const slot of slots) {
    if (!slot.facultyId) continue;
    const k = key(slot.facultyId.toString(), slot.day, slot.period);
    if (seen[k]) {
      violations.push({
        type: 'faculty_double_booking',
        constraint: HARD_CONSTRAINT,
        severity: 'critical',
        message: `Faculty "${slot.facultyName || slot.facultyId}" is assigned to two classes simultaneously on ${slot.day} Period ${slot.period}.`,
        slots: [seen[k], slot],
        resolution: `Reassign one of the classes to a different faculty or reschedule to a free period.`,
      });
    } else {
      seen[k] = slot;
    }
  }
  return violations;
};

// ─── Classroom Conflict Validation ───────────────────────────────────────────

const validateClassroomConflicts = (schedule) => {
  const violations = [];
  const slots = getNonBreakSlots(schedule);
  const seen = {};

  for (const slot of slots) {
    if (!slot.room) continue;
    const k = key(slot.room, slot.day, slot.period);
    if (seen[k]) {
      violations.push({
        type: 'classroom_double_booking',
        constraint: HARD_CONSTRAINT,
        severity: 'critical',
        message: `Room "${slot.room}" is double-booked on ${slot.day} Period ${slot.period}.`,
        slots: [seen[k], slot],
        resolution: `Move one class to an available room or different time slot.`,
      });
    } else {
      seen[k] = slot;
    }
  }
  return violations;
};

// ─── Laboratory Conflict Validation ──────────────────────────────────────────

const validateLaboratoryConflicts = (labScheduleSlots) => {
  const violations = [];
  const seen = {};

  for (const slot of labScheduleSlots || []) {
    if (!slot.labName) continue;
    const k = key(slot.labName, slot.day, slot.period);
    if (seen[k]) {
      violations.push({
        type: 'lab_double_booking',
        constraint: HARD_CONSTRAINT,
        severity: 'critical',
        message: `Lab "${slot.labName}" is double-booked on ${slot.day} Period ${slot.period}.`,
        slots: [seen[k], slot],
        resolution: `Reschedule one lab session or split into sub-batches using a different lab.`,
      });
    } else {
      seen[k] = slot;
    }
  }
  return violations;
};

// ─── Student (Section) Conflict Validation ───────────────────────────────────

const validateStudentConflicts = (schedule) => {
  const violations = [];
  const slots = getNonBreakSlots(schedule);
  const seen = {};

  for (const slot of slots) {
    if (!slot.section) continue;
    const k = key(slot.section, slot.day, slot.period);
    if (seen[k]) {
      violations.push({
        type: 'student_overlap',
        constraint: HARD_CONSTRAINT,
        severity: 'critical',
        message: `Section "${slot.section}" has two subjects scheduled at the same time on ${slot.day} Period ${slot.period}.`,
        slots: [seen[k], slot],
        resolution: `Move one of the subjects to a different period for Section ${slot.section}.`,
      });
    } else {
      seen[k] = slot;
    }
  }
  return violations;
};

// ─── Faculty Availability Validation ─────────────────────────────────────────

const validateFacultyAvailability = (schedule, facultyList) => {
  const violations = [];
  const slots = getNonBreakSlots(schedule);
  const facultyMap = {};
  for (const f of facultyList) facultyMap[f._id.toString()] = f;

  for (const slot of slots) {
    if (!slot.facultyId) continue;
    const faculty = facultyMap[slot.facultyId.toString()];
    if (!faculty) continue;

    const unavailable = (faculty.availability || []).find(
      (a) => a.day === slot.day && a.period === slot.period && !a.isAvailable
    );

    if (unavailable) {
      violations.push({
        type: 'faculty_unavailable',
        constraint: HARD_CONSTRAINT,
        severity: 'high',
        message: `Faculty "${faculty.name}" is marked unavailable on ${slot.day} Period ${slot.period} but assigned to "${slot.subjectName}".`,
        facultyId: faculty._id,
        facultyName: faculty.name,
        day: slot.day,
        period: slot.period,
        reason: unavailable.reason || 'Marked unavailable',
        resolution: `Reschedule this class to a period when ${faculty.name} is available.`,
      });
    }

    const nonPreferred = (faculty.availability || []).find(
      (a) => a.day === slot.day && a.period === slot.period && a.isAvailable && !a.isPreferred
    );
    if (nonPreferred) {
      violations.push({
        type: 'faculty_non_preferred_slot',
        constraint: SOFT_CONSTRAINT,
        severity: 'low',
        message: `Faculty "${faculty.name}" is assigned to a non-preferred slot on ${slot.day} Period ${slot.period}.`,
        facultyId: faculty._id,
        facultyName: faculty.name,
        day: slot.day,
        period: slot.period,
        resolution: `Consider moving this class to a preferred slot for ${faculty.name} if possible.`,
      });
    }
  }
  return violations;
};

// ─── Workload Validation ──────────────────────────────────────────────────────

const validateFacultyWorkload = (schedule, facultyList) => {
  const violations = [];
  const hoursPerFaculty = {};
  const slots = getNonBreakSlots(schedule);

  for (const slot of slots) {
    if (!slot.facultyId) continue;
    const id = slot.facultyId.toString();
    hoursPerFaculty[id] = (hoursPerFaculty[id] || 0) + 1;
  }

  for (const faculty of facultyList) {
    const id = faculty._id.toString();
    const scheduledHours = hoursPerFaculty[id] || 0;
    const maxHours = faculty.maxWeeklyHours || 18;
    const utilization = Math.round((scheduledHours / maxHours) * 100);

    if (scheduledHours > maxHours) {
      violations.push({
        type: 'faculty_overload',
        constraint: SOFT_CONSTRAINT,
        severity: 'high',
        message: `Faculty "${faculty.name}" is assigned ${scheduledHours} hrs/week, exceeding the maximum of ${maxHours} hrs/week (${utilization}% utilization).`,
        facultyId: faculty._id,
        facultyName: faculty.name,
        scheduledHours,
        maxHours,
        utilizationPercent: utilization,
        resolution: `Reduce load by ${scheduledHours - maxHours} hours or redistribute to underutilized faculty.`,
      });
    } else if (utilization < 50 && scheduledHours > 0) {
      violations.push({
        type: 'faculty_underutilized',
        constraint: WARNING,
        severity: 'low',
        message: `Faculty "${faculty.name}" is only ${utilization}% utilized (${scheduledHours}/${maxHours} hrs/week).`,
        facultyId: faculty._id,
        facultyName: faculty.name,
        scheduledHours,
        maxHours,
        utilizationPercent: utilization,
        resolution: `Consider assigning additional subjects or activities to better utilize ${faculty.name}'s capacity.`,
      });
    }
  }
  return violations;
};

// ─── Timetable Gap Validation ─────────────────────────────────────────────────

const validateTimetableGaps = (schedule) => {
  const violations = [];
  const slots = getNonBreakSlots(schedule);

  const sectionDaySlots = {};
  for (const slot of slots) {
    if (!slot.section) continue;
    const k = key(slot.section, slot.day);
    if (!sectionDaySlots[k]) sectionDaySlots[k] = [];
    sectionDaySlots[k].push(slot.period);
  }

  for (const [k, periods] of Object.entries(sectionDaySlots)) {
    const sorted = [...new Set(periods)].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) {
      const gap = sorted[i] - sorted[i - 1] - 1;
      if (gap > 1) {
        const [section, day] = k.split('::');
        violations.push({
          type: 'timetable_gap',
          constraint: SOFT_CONSTRAINT,
          severity: 'medium',
          message: `Section "${section}" has a ${gap}-period gap on ${day} (between Periods ${sorted[i - 1]} and ${sorted[i]}).`,
          section,
          day,
          gapPeriods: gap,
          beforePeriod: sorted[i - 1],
          afterPeriod: sorted[i],
          resolution: `Fill the gap with a subject or free period to avoid student idle time.`,
        });
      }
    }
  }
  return violations;
};

// ─── Lab Consecutive Periods Validation ──────────────────────────────────────

const validateLabConsecutivePeriods = (schedule) => {
  const violations = [];
  const labSlots = getNonBreakSlots(schedule).filter((s) => s.subjectType === 'practical');

  const labSectionDay = {};
  for (const slot of labSlots) {
    const k = key(slot.subjectName || '', slot.section || '', slot.day);
    if (!labSectionDay[k]) labSectionDay[k] = [];
    labSectionDay[k].push(slot.period);
  }

  for (const [k, periods] of Object.entries(labSectionDay)) {
    const sorted = [...new Set(periods)].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] - sorted[i - 1] !== 1) {
        const [subject, section, day] = k.split('::');
        violations.push({
          type: 'lab_non_consecutive',
          constraint: SOFT_CONSTRAINT,
          severity: 'medium',
          message: `Lab session for "${subject}" (Section ${section}) on ${day} is not in consecutive periods (${sorted.join(', ')}).`,
          subject,
          section,
          day,
          periods: sorted,
          resolution: `Reschedule lab sessions to consecutive periods for uninterrupted 3-hour practical sessions.`,
        });
      }
    }
  }
  return violations;
};

// ─── Prerequisite Order Validation ───────────────────────────────────────────

const validatePrerequisiteOrder = (subjects) => {
  const violations = [];
  const semBySid = {};
  for (const s of subjects) semBySid[s._id.toString()] = s.semester;

  for (const s of subjects) {
    for (const prereq of s.prerequisites || []) {
      const pid = prereq.subjectId?.toString();
      if (!pid) continue;
      const prereqSem = semBySid[pid];
      if (prereqSem !== undefined && prereqSem >= s.semester) {
        violations.push({
          type: 'prerequisite_order',
          constraint: HARD_CONSTRAINT,
          severity: 'critical',
          message: `Prerequisite violation: "${prereq.subjectName}" (Sem ${prereqSem}) appears in the same or later semester as "${s.name}" (Sem ${s.semester}).`,
          subjectId: s._id,
          subjectName: s.name,
          subjectSemester: s.semester,
          prerequisiteId: pid,
          prerequisiteName: prereq.subjectName,
          prerequisiteSemester: prereqSem,
          resolution: `Move "${prereq.subjectName}" to Semester ${s.semester - 1} or earlier, or move "${s.name}" to a later semester.`,
        });
      }
    }
  }
  return violations;
};

// ─── Master Validation ───────────────────────────────────────────────────────

const validateTimetable = ({ schedule, labSchedule, facultyList, subjects }) => {
  const facultyConflicts = validateFacultyConflicts(schedule);
  const classroomConflicts = validateClassroomConflicts(schedule);
  const labConflicts = validateLaboratoryConflicts(labSchedule);
  const studentConflicts = validateStudentConflicts(schedule);
  const availabilityViolations = validateFacultyAvailability(schedule, facultyList);
  const workloadViolations = validateFacultyWorkload(schedule, facultyList);
  const gapViolations = validateTimetableGaps(schedule);
  const labConsecutiveViolations = validateLabConsecutivePeriods(schedule);
  const prerequisiteViolations = validatePrerequisiteOrder(subjects);

  const allViolations = [
    ...facultyConflicts,
    ...classroomConflicts,
    ...labConflicts,
    ...studentConflicts,
    ...availabilityViolations,
    ...workloadViolations,
    ...gapViolations,
    ...labConsecutiveViolations,
    ...prerequisiteViolations,
  ];

  const hard = allViolations.filter((v) => v.constraint === HARD_CONSTRAINT);
  const soft = allViolations.filter((v) => v.constraint === SOFT_CONSTRAINT);
  const warnings = allViolations.filter((v) => v.constraint === WARNING);

  const validationScore = Math.max(0, 100 - hard.length * 15 - soft.length * 5 - warnings.length * 2);

  return {
    isValid: hard.length === 0,
    validationScore,
    summary: {
      total: allViolations.length,
      hard: hard.length,
      soft: soft.length,
      warnings: warnings.length,
      validatedAt: new Date().toISOString(),
    },
    breakdown: {
      facultyConflicts: facultyConflicts.length,
      classroomConflicts: classroomConflicts.length,
      labConflicts: labConflicts.length,
      studentConflicts: studentConflicts.length,
      availabilityViolations: availabilityViolations.filter((v) => v.constraint === HARD_CONSTRAINT).length,
      workloadViolations: workloadViolations.length,
      gapViolations: gapViolations.length,
      labConsecutiveViolations: labConsecutiveViolations.length,
      prerequisiteViolations: prerequisiteViolations.length,
    },
    violations: { hard, soft, warnings },
    all: allViolations,
  };
};

module.exports = {
  validateTimetable,
  validateFacultyConflicts,
  validateClassroomConflicts,
  validateLaboratoryConflicts,
  validateStudentConflicts,
  validateFacultyAvailability,
  validateFacultyWorkload,
  validateTimetableGaps,
  validateLabConsecutivePeriods,
  validatePrerequisiteOrder,
};
