import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addWorkingDays,
  calculateEarliestStart,
  detectCycle,
  getWorkingDaysDiff,
  rollToNextWorkingDay,
  runScheduler,
} from '../src/services/schedulingEngine.ts';

test('rollToNextWorkingDay skips Saturday and Sunday without timezone drift', () => {
  // 2026-12-19 is Saturday -> Monday 2026-12-21
  assert.equal(rollToNextWorkingDay('2026-12-19'), '2026-12-21');
  // 2026-12-18 is Friday -> unchanged
  assert.equal(rollToNextWorkingDay('2026-12-18'), '2026-12-18');
});

test('addWorkingDays supports positive, zero, and negative offsets', () => {
  assert.equal(addWorkingDays('2026-12-18', 1), '2026-12-21'); // Fri + 1 working day = Mon
  assert.equal(addWorkingDays('2026-12-21', -1), '2026-12-18'); // Mon - 1 working day = Fri
  assert.equal(addWorkingDays('2026-12-19', 0), '2026-12-21'); // Sat + 0 rolls to Mon
});

test('getWorkingDaysDiff counts inclusive working days', () => {
  assert.equal(getWorkingDaysDiff('2026-12-18', '2026-12-21'), 2); // Fri + Mon
  assert.equal(getWorkingDaysDiff('2026-12-22', '2026-12-21'), 0);
});

test('calculateEarliestStart handles FS, SS, FF, and SF dependencies', () => {
  assert.equal(calculateEarliestStart('2026-12-14', '2026-12-16', 'FS', 0, 2), '2026-12-17');
  assert.equal(calculateEarliestStart('2026-12-14', '2026-12-16', 'SS', 1, 2), '2026-12-15');
  assert.equal(calculateEarliestStart('2026-12-14', '2026-12-16', 'FF', 0, 2), '2026-12-15');
  assert.equal(calculateEarliestStart('2026-12-16', '2026-12-18', 'SF', 0, 3), '2026-12-14');
});

test('runScheduler takes the max earliest start across multiple predecessors', () => {
  const tasks = [
    { id: 1, title: 'A', startDate: '2026-12-14', dueDate: '2026-12-18', durationDays: 5 },
    { id: 2, title: 'B', startDate: '2026-12-14', dueDate: '2026-12-15', durationDays: 2 },
    { id: 3, title: 'C', startDate: '2026-12-15', dueDate: '2026-12-16', durationDays: 2 },
  ];
  const deps = [
    { id: 1, predecessorId: 1, successorId: 3, depType: 'FS', lagDays: 0 },
    { id: 2, predecessorId: 2, successorId: 3, depType: 'FS', lagDays: 0 },
  ];
  const result = runScheduler(tasks, deps, 'strict');
  const taskC = result.tasks.find((t) => t.id === 3);
  assert.equal(taskC?.startDate, '2026-12-21');
  assert.equal(taskC?.dueDate, '2026-12-22');
});

test('detectCycle identifies cycles and returns null on DAGs', () => {
  assert.equal(
    detectCycle(
      [{ id: 1, predecessorId: 1, successorId: 2, depType: 'FS', lagDays: 0 }],
      [1, 2]
    ),
    null
  );
  const cycle = detectCycle(
    [
      { id: 1, predecessorId: 1, successorId: 2, depType: 'FS', lagDays: 0 },
      { id: 2, predecessorId: 2, successorId: 1, depType: 'FS', lagDays: 0 },
    ],
    [1, 2]
  );
  assert.ok(Array.isArray(cycle) && cycle.length >= 2);
});
