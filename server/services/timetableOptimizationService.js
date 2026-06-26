'use strict';

const { detectAllConflicts, CONFLICT_TYPES } = require('./conflictDetectionService');

/**
 * TimetableOptimizationEngine
 * Validates hard/soft constraints and attempts automated conflict resolution.
 */

// ─── Constants ───────────────────────────────────────────────────────────────

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DEFAULT_TIME_SLOTS = [
  { period: 1, startTime: '08:00', endTime: '09:00', isBreak: false },
  { period: 2, startTime: '09:00', endTime: '10:00', isBreak: false },
  { period: 3, startTime: '10:00', endTime: '11:00', isBreak: false },
  { period: 4, startTime: '11:00', endTime: '11:15', isBreak: true },
  { period: 5, startTime: '11:15', endTime: '12:15', isBreak: false },
  { period: 6, startTime: '12:15', endTime: '13:00', isBreak: false },
  { period: 7, startTime: '13:00', endTime: '14:00', isBreak: true },
  { period: 8, startTime: '14:00', endTime: '15:00', isBreak: false },
  { period: 9, startTime: '15:00', endTime: '16:00', isBreak: false },
  { period: 10, startTime: '16:00', endTime: '17:00', isBreak: false },
];

// ─── Hard Constraint Validators ──────────────────────────────────────────────

/**
 * Validate hard constraints for a proposed schedule
 */
const validateHardConstraints = (schedule, facultyList, subjects) => {
  const violations = [];

  // HC-1: No faculty overlap
  const facultyMap = {};
  for (const slot of schedule) {
    if (!slot.facultyId || slot.isBreak || slot.isFree) continue;
    const key = `${slot.facultyId}__${slot.day}__${slot.period}`;
    if (facultyMap[key]) {
      violations.push({
        constraint: 'HC-1',
        description: `Faculty "${slot.facultyName}" assigned twice on ${slot.day} Period ${slot.period}`,
        slot,
      });
    } else {
      facultyMap[key] = slot;
    }
  }

  // HC-2: No classroom overlap
  const roomMap = {};
  for (const slot of schedule) {
    if (!slot.room || slot.isBreak || slot.isFree) continue;
    const key = `${slot.room}__${slot.day}__${slot.period}`;
    if (roomMap[key]) {
      violations.push({
        constraint: 'HC-2',
        description: `Room "${slot.room}" double-booked on ${slot.day} Period ${slot.period}`,
        slot,
      });
    } else {
      roomMap[key] = slot;
    }
  }

  // HC-3: No student section overlap
  const sectionMap = {};
  for (const slot of schedule) {
    if (!slot.section || slot.isBreak || slot.isFree) continue;
    const key = `${slot.section}__${slot.day}__${slot.period}`;
    if (sectionMap[key]) {
      violations.push({
        constraint: 'HC-3',
        description: `Section "${slot.section}" has two classes on ${slot.day} Period ${slot.period}`,
        slot,
      });
    } else {
      sectionMap[key] = slot;
    }
  }

  // HC-4: Faculty must be available at assigned slot
  for (const slot of schedule) {
    if (!slot.facultyId || slot.isBreak || slot.isFree) continue;
    const faculty = facultyList.find((f) => f._id.toString() === slot.facultyId.toString());
    if (!faculty) continue;
    const isUnavailable = faculty.availability?.some(
      (a) => a.day === slot.day && a.period === slot.period && !a.isAvailable
    );
    if (isUnavailable) {
      violations.push({
        constraint: 'HC-4',
        description: `Faculty "${slot.facultyName}" is unavailable on ${slot.day} Period ${slot.period}`,
        slot,
      });
    }
  }

  return violations;
};

/**
 * Evaluate soft constraint score (higher = better schedule)
 */
const evaluateSoftConstraints = (schedule, facultyList) => {
  let score = 100;
  const penalties = [];

  // SC-1: Faculty preference satisfaction
  for (const slot of schedule) {
    if (!slot.facultyId || slot.isBreak || slot.isFree) continue;
    const faculty = facultyList.find((f) => f._id.toString() === slot.facultyId.toString());
    if (!faculty) continue;
    const isPreferred = faculty.availability?.some(
      (a) => a.day === slot.day && a.period === slot.period && a.isPreferred
    );
    if (!isPreferred) {
      score -= 0.5;
      penalties.push({ constraint: 'SC-1', description: `Non-preferred slot assigned to "${slot.facultyName}"` });
    }
  }

  // SC-2: No timetable gaps for students (free periods between classes)
  const sectionSchedule = {};
  for (const slot of schedule) {
    if (!slot.section || slot.isBreak || slot.isFree) continue;
    const key = `${slot.section}__${slot.day}`;
    if (!sectionSchedule[key]) sectionSchedule[key] = [];
    sectionSchedule[key].push(slot.period);
  }
  for (const [, periods] of Object.entries(sectionSchedule)) {
    const sorted = [...new Set(periods)].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) {
      const gap = sorted[i] - sorted[i - 1] - 1;
      if (gap > 1) {
        score -= gap * 2;
        penalties.push({ constraint: 'SC-2', description: `${gap}-period gap in timetable` });
      }
    }
  }

  // SC-3: Labs should be in consecutive periods (3-hour blocks)
  const labSlots = schedule.filter((s) => s.subjectType === 'practical' && !s.isBreak);
  for (const lab of labSlots) {
    const consecutive = labSlots.some(
      (l) => l.day === lab.day && l.section === lab.section && l.period === lab.period + 1
    );
    if (!consecutive) {
      score -= 3;
      penalties.push({ constraint: 'SC-3', description: `Lab session not in consecutive blocks on ${lab.day}` });
    }
  }

  // SC-4: Balanced workload across the week
  const dayLoad = {};
  for (const day of DAYS) dayLoad[day] = 0;
  for (const slot of schedule) {
    if (!slot.isBreak && !slot.isFree) dayLoad[slot.day] = (dayLoad[slot.day] || 0) + 1;
  }
  const loads = Object.values(dayLoad).filter((l) => l > 0);
  if (loads.length > 1) {
    const avg = loads.reduce((a, b) => a + b, 0) / loads.length;
    const variance = loads.reduce((sum, l) => sum + Math.pow(l - avg, 2), 0) / loads.length;
    if (variance > 4) {
      score -= Math.min(10, variance);
      penalties.push({ constraint: 'SC-4', description: `Unbalanced daily class distribution (variance: ${variance.toFixed(2)})` });
    }
  }

  // SC-5: Theory subjects preferred in morning (periods 1–4)
  const theoryInAfternoon = schedule.filter(
    (s) => s.subjectType === 'theory' && s.period >= 6 && !s.isBreak
  );
  score -= theoryInAfternoon.length * 1;
  if (theoryInAfternoon.length > 0) {
    penalties.push({
      constraint: 'SC-5',
      description: `${theoryInAfternoon.length} theory subjects scheduled in afternoon slots`,
    });
  }

  return {
    score: Math.max(0, Math.round(score)),
    penalties,
  };
};

/**
 * Attempt to auto-resolve hard conflicts by rescheduling conflicting slots
 * Returns modified schedule and unresolved conflicts
 */
const resolveConflicts = (schedule, facultyList, timeSlots = DEFAULT_TIME_SLOTS) => {
  const resolved = [];
  const unresolved = [];
  let workingSchedule = [...schedule];

  // Group non-break slots by faculty+day+period to find duplicates
  const facultySlotMap = {};
  for (const slot of workingSchedule) {
    if (!slot.facultyId || slot.isBreak || slot.isFree) continue;
    const key = `${slot.facultyId}__${slot.day}__${slot.period}`;
    if (!facultySlotMap[key]) facultySlotMap[key] = [];
    facultySlotMap[key].push(slot);
  }

  // For each conflict: try to find an alternative slot
  const availablePeriods = timeSlots.filter((t) => !t.isBreak);

  for (const [, slots] of Object.entries(facultySlotMap)) {
    if (slots.length <= 1) continue;

    // Keep the first slot, try to move subsequent ones
    const [, ...conflictingSlots] = slots;

    for (const conflictSlot of conflictingSlots) {
      let moved = false;

      for (const day of DAYS) {
        for (const timeSlot of availablePeriods) {
          // Check if this alternative slot is free for this faculty
          const altKey = `${conflictSlot.facultyId}__${day}__${timeSlot.period}`;
          const altRoomKey = `${conflictSlot.room}__${day}__${timeSlot.period}`;
          const altSectionKey = `${conflictSlot.section}__${day}__${timeSlot.period}`;

          const facultyFree = !facultySlotMap[altKey] || facultySlotMap[altKey].length === 0;
          const roomFree = !workingSchedule.some(
            (s) => s.room === conflictSlot.room && s.day === day && s.period === timeSlot.period
          );
          const sectionFree = !workingSchedule.some(
            (s) => s.section === conflictSlot.section && s.day === day && s.period === timeSlot.period && !s.isBreak && !s.isFree
          );

          if (facultyFree && roomFree && sectionFree) {
            const updatedSlot = {
              ...conflictSlot,
              day,
              period: timeSlot.period,
              startTime: timeSlot.startTime,
              endTime: timeSlot.endTime,
            };
            workingSchedule = workingSchedule.map((s) =>
              s === conflictSlot ? updatedSlot : s
            );
            facultySlotMap[altKey] = [updatedSlot];
            moved = true;
            resolved.push({
              originalSlot: conflictSlot,
              movedTo: { day, period: timeSlot.period },
              reason: 'Faculty overlap resolved by rescheduling',
            });
            break;
          }
        }
        if (moved) break;
      }

      if (!moved) {
        unresolved.push({
          slot: conflictSlot,
          reason: 'No available alternative slot found for faculty conflict resolution',
        });
      }
    }
  }

  return { schedule: workingSchedule, resolved, unresolved };
};

/**
 * Generate an initial timetable from a list of subjects and faculty assignments
 */
const generateInitialTimetable = ({
  subjects,
  facultyAssignments,
  workingDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  timeSlots = DEFAULT_TIME_SLOTS,
  section = 'A',
}) => {
  const schedule = [];
  const availablePeriods = timeSlots.filter((t) => !t.isBreak);

  // Add break slots
  for (const day of workingDays) {
    for (const ts of timeSlots.filter((t) => t.isBreak)) {
      schedule.push({
        day,
        period: ts.period,
        startTime: ts.startTime,
        endTime: ts.endTime,
        isBreak: true,
        isFree: false,
      });
    }
  }

  // Track allocated slots
  const usedSlots = new Set();

  for (const subject of subjects) {
    const assignment = facultyAssignments.find(
      (a) => a.subjectId?.toString() === subject._id?.toString()
    );
    const faculty = assignment || {};
    const hoursNeeded = subject.hoursPerWeek || 3;
    let hoursPlaced = 0;

    for (const day of workingDays) {
      if (hoursPlaced >= hoursNeeded) break;
      for (const ts of availablePeriods) {
        if (hoursPlaced >= hoursNeeded) break;

        const slotId = `${day}__${ts.period}__${section}`;
        const facultySlotId = faculty.facultyId
          ? `${faculty.facultyId}__${day}__${ts.period}`
          : null;

        if (
          !usedSlots.has(slotId) &&
          (!facultySlotId || !usedSlots.has(facultySlotId))
        ) {
          schedule.push({
            day,
            period: ts.period,
            startTime: ts.startTime,
            endTime: ts.endTime,
            subjectId: subject._id,
            subjectName: subject.name,
            subjectCode: subject.code,
            subjectType: subject.category === 'practical' ? 'practical' : 'theory',
            facultyId: faculty.facultyId || null,
            facultyName: faculty.facultyName || null,
            section,
            isBreak: false,
            isFree: false,
          });

          usedSlots.add(slotId);
          if (facultySlotId) usedSlots.add(facultySlotId);
          hoursPlaced++;
        }
      }
    }
  }

  return schedule;
};

/**
 * Full optimization pipeline
 */
const optimizeTimetable = ({
  subjects,
  facultyAssignments,
  facultyList,
  workingDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  timeSlots = DEFAULT_TIME_SLOTS,
  section = 'A',
  roomCapacityMap = {},
  sectionStrengthMap = {},
}) => {
  // Step 1: Generate initial schedule
  let schedule = generateInitialTimetable({ subjects, facultyAssignments, workingDays, timeSlots, section });

  // Step 2: Validate hard constraints
  const hardViolations = validateHardConstraints(schedule, facultyList, subjects);

  // Step 3: Attempt conflict resolution
  const { schedule: resolvedSchedule, resolved, unresolved } = resolveConflicts(schedule, facultyList, timeSlots);
  schedule = resolvedSchedule;

  // Step 4: Re-validate after resolution
  const finalHardViolations = validateHardConstraints(schedule, facultyList, subjects);

  // Step 5: Evaluate soft constraints
  const { score: softScore, penalties } = evaluateSoftConstraints(schedule, facultyList);

  // Step 6: Run full conflict detection
  const conflictReport = detectAllConflicts({
    schedule,
    facultyList,
    subjects,
    roomCapacityMap,
    sectionStrengthMap,
  });

  const optimizationScore = Math.round(
    (conflictReport.summary.conflictScore * 0.6 + softScore * 0.4)
  );

  return {
    schedule,
    optimization: {
      score: optimizationScore,
      hardConstraintsPassed: finalHardViolations.length === 0,
      initialViolations: hardViolations.length,
      resolvedConflicts: resolved.length,
      unresolvedConflicts: unresolved.length,
      softConstraintScore: softScore,
      softPenalties: penalties,
    },
    conflicts: conflictReport,
    resolved,
    unresolved,
    insights: generateInsights(schedule, conflictReport, softScore),
  };
};

/**
 * Generate human-readable insights about the timetable
 */
const generateInsights = (schedule, conflictReport, softScore) => {
  const insights = [];

  if (conflictReport.summary.hardConflicts === 0) {
    insights.push({ type: 'success', priority: 'success', message: 'All hard constraints satisfied — no faculty, classroom, or student overlaps detected.' });
  }

  if (softScore >= 90) {
    insights.push({ type: 'quality', priority: 'success', message: `Excellent soft constraint satisfaction score: ${softScore}/100.` });
  } else if (softScore < 70) {
    insights.push({ type: 'quality', priority: 'warning', message: `Soft constraint score is ${softScore}/100. Consider adjusting faculty preferences and class distribution.` });
  }

  const labSlots = schedule.filter((s) => s.subjectType === 'practical' && !s.isBreak);
  if (labSlots.length > 0) {
    const afternoonLabs = labSlots.filter((s) => s.period >= 6).length;
    if (afternoonLabs > labSlots.length * 0.6) {
      insights.push({ type: 'labs', priority: 'info', message: `${afternoonLabs} of ${labSlots.length} lab sessions are in afternoon slots, which is optimal for 3-hour blocks.` });
    }
  }

  if (conflictReport.breakdown.workloadConflicts > 0) {
    insights.push({ type: 'workload', priority: 'warning', message: `${conflictReport.breakdown.workloadConflicts} faculty workload issues detected. Review faculty load distribution.` });
  }

  return insights;
};

module.exports = {
  optimizeTimetable,
  validateHardConstraints,
  evaluateSoftConstraints,
  resolveConflicts,
  generateInitialTimetable,
  DEFAULT_TIME_SLOTS,
  DAYS,
};
