import type { Dependency, DependencyType, ProjectTask, AutoShiftMode } from '@/types/project';

export interface ScheduleCalculationResult {
  tasks: ProjectTask[];
  shiftedTasks: { id: number; title: string; oldStart: string; newStart: string }[];
  conflicts: { taskId: number; message: string }[];
}

/**
 * Parses a YYYY-MM-DD string as UTC midnight so date arithmetic never shifts across timezones.
 */
function parseUtcDate(dateStr: string): Date {
  const clean = String(dateStr || '').split('T')[0];
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return new Date(dateStr);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatUtcDate(d: Date): string {
  return d.toISOString().split('T')[0];
}

/**
 * Checks if a UTC date falls on a weekend (Saturday = 6, Sunday = 0).
 */
export function isWeekend(d: Date): boolean {
  const day = d.getUTCDay();
  return day === 0 || day === 6;
}

/**
 * Rolls date forward if it falls on Saturday or Sunday.
 */
export function rollToNextWorkingDay(dateStr: string): string {
  const d = parseUtcDate(dateStr);
  while (isWeekend(d)) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return formatUtcDate(d);
}

/**
 * Adds (or subtracts when negative) working days to a start date, skipping weekends.
 */
export function addWorkingDays(startDateStr: string, days: number): string {
  const d = parseUtcDate(startDateStr);
  const step = days >= 0 ? 1 : -1;
  let remaining = Math.abs(Math.trunc(days));
  while (remaining > 0) {
    d.setUTCDate(d.getUTCDate() + step);
    if (!isWeekend(d)) {
      remaining--;
    }
  }
  while (isWeekend(d)) {
    d.setUTCDate(d.getUTCDate() + (step >= 0 ? 1 : -1));
  }
  return formatUtcDate(d);
}

/**
 * Difference in working days between two dates (inclusive).
 */
export function getWorkingDaysDiff(startStr: string, endStr: string): number {
  const start = parseUtcDate(startStr);
  const end = parseUtcDate(endStr);
  if (start > end) return 0;

  let count = 0;
  const cur = new Date(start.getTime());
  while (cur <= end) {
    if (!isWeekend(cur)) {
      count++;
    }
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return count;
}

/**
 * Cycle detection using Depth-First Search.
 * Returns the cycle path (e.g., [1, 2, 3, 1]) if a cycle exists, or null.
 */
export function detectCycle(dependencies: Dependency[], taskIds: number[]): number[] | null {
  const adj = new Map<number, number[]>();
  taskIds.forEach((id) => adj.set(id, []));

  dependencies.forEach((dep) => {
    if (adj.has(dep.predecessorId)) {
      adj.get(dep.predecessorId)?.push(dep.successorId);
    }
  });

  const visited = new Set<number>();
  const recStack = new Set<number>();
  const path: number[] = [];

  const dfs = (curr: number): boolean => {
    visited.add(curr);
    recStack.add(curr);
    path.push(curr);

    const neighbors = adj.get(curr) || [];
    for (const next of neighbors) {
      if (!visited.has(next)) {
        if (dfs(next)) return true;
      } else if (recStack.has(next)) {
        path.push(next);
        return true;
      }
    }

    recStack.delete(curr);
    path.pop();
    return false;
  };

  for (const id of taskIds) {
    if (!visited.has(id)) {
      if (dfs(id)) return path;
    }
  }
  return null;
}

/**
 * Evaluates dependency constraint and returns the earliest allowable start date.
 */
export function calculateEarliestStart(
  predStart: string,
  predDue: string,
  depType: DependencyType,
  lagDays: number,
  succDurationDays: number
): string {
  switch (depType) {
    case 'FS':
      // Successor starts after predecessor finishes + 1 + lag
      return addWorkingDays(predDue, 1 + lagDays);
    case 'SS':
      // Successor starts after predecessor starts + lag
      return addWorkingDays(predStart, lagDays);
    case 'FF': {
      // Successor finishes after predecessor finishes + lag
      const targetFinish = addWorkingDays(predDue, lagDays);
      return addWorkingDays(targetFinish, -(Math.max(1, succDurationDays) - 1));
    }
    case 'SF': {
      // Successor finishes after predecessor starts + lag
      const targetFinish = addWorkingDays(predStart, lagDays);
      return addWorkingDays(targetFinish, -(Math.max(1, succDurationDays) - 1));
    }
  }
}

/**
 * Main Scheduling Engine:
 * Topologically sorts tasks, applies auto-shift, and computes Critical Path & Float.
 */
export function runScheduler(
  tasks: ProjectTask[],
  dependencies: Dependency[],
  autoShiftMode: AutoShiftMode = 'flexible'
): ScheduleCalculationResult {
  const taskMap = new Map<number, ProjectTask>(tasks.map((t) => [t.id, { ...t }]));
  const shiftedTasks: { id: number; title: string; oldStart: string; newStart: string }[] = [];
  const conflicts: { taskId: number; message: string }[] = [];

  // Group dependencies by successor
  const predMap = new Map<number, Dependency[]>();
  dependencies.forEach((dep) => {
    if (!predMap.has(dep.successorId)) predMap.set(dep.successorId, []);
    predMap.get(dep.successorId)!.push(dep);
  });

  if (autoShiftMode !== 'off') {
    // Propagate shifts forward
    let hasChanges = true;
    let iteration = 0;
    while (hasChanges && iteration < 50) {
      hasChanges = false;
      iteration++;

      for (const [succId, deps] of predMap.entries()) {
        const succ = taskMap.get(succId);
        if (!succ || !succ.startDate || !succ.dueDate) continue;

        let maxEarliestAllowed = '';
        for (const dep of deps) {
          const pred = taskMap.get(dep.predecessorId);
          if (!pred || !pred.startDate || !pred.dueDate) continue;

          const earliestAllowed = calculateEarliestStart(
            pred.startDate,
            pred.dueDate,
            dep.depType,
            dep.lagDays,
            succ.durationDays || 1
          );
          if (!maxEarliestAllowed || earliestAllowed > maxEarliestAllowed) {
            maxEarliestAllowed = earliestAllowed;
          }
        }

        if (
          maxEarliestAllowed &&
          (autoShiftMode === 'strict' || succ.startDate < maxEarliestAllowed)
        ) {
          if (succ.startDate !== maxEarliestAllowed) {
            const oldStart = succ.startDate;
            succ.startDate = maxEarliestAllowed;
            succ.dueDate = addWorkingDays(maxEarliestAllowed, Math.max(1, succ.durationDays || 1) - 1);
            shiftedTasks.push({
              id: succ.id,
              title: succ.title,
              oldStart,
              newStart: succ.startDate,
            });
            hasChanges = true;
          }
        }
      }
    }
  } else {
    // AutoShift is Off: Record conflicts without moving dates
    for (const [succId, deps] of predMap.entries()) {
      const succ = taskMap.get(succId);
      if (!succ || !succ.startDate) continue;

      for (const dep of deps) {
        const pred = taskMap.get(dep.predecessorId);
        if (!pred || !pred.dueDate) continue;

        const earliestAllowed = calculateEarliestStart(
          pred.startDate || pred.dueDate,
          pred.dueDate,
          dep.depType,
          dep.lagDays,
          succ.durationDays || 1
        );

        if (succ.startDate < earliestAllowed) {
          conflicts.push({
            taskId: succ.id,
            message: `Starts before predecessor "${pred.title}" allows (earliest: ${earliestAllowed})`,
          });
        }
      }
    }
  }

  // Calculate Critical Path (Float <= 0)
  const scheduledList = Array.from(taskMap.values());
  let maxProjectDate = '';
  scheduledList.forEach((t) => {
    if (t.dueDate && (!maxProjectDate || t.dueDate > maxProjectDate)) {
      maxProjectDate = t.dueDate;
    }
  });

  if (maxProjectDate) {
    scheduledList.forEach((t) => {
      if (t.dueDate) {
        const diff = Math.max(0, getWorkingDaysDiff(t.dueDate, maxProjectDate) - 1);
        t.totalFloatDays = diff;
        t.isCritical = t.totalFloatDays <= 0;
      }
    });
  }

  return {
    tasks: scheduledList,
    shiftedTasks,
    conflicts,
  };
}
