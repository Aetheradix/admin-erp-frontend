import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateProjectProgress, projectProgressColor } from '../src/domain/projects/projectProgress.ts';

test('uses completed sprints when a project has sprints', () => {
  assert.deepEqual(
    calculateProjectProgress({ sprint_count: 5, completed_sprint_count: 2, task_count: 8, completed_task_count: 7 }),
    { percent: 40, completed: 2, total: 5, unit: 'sprints' }
  );
});

test('excludes cancelled tickets from task progress', () => {
  assert.deepEqual(
    calculateProjectProgress({ task_count: 5, completed_task_count: 2, cancelled_task_count: 1 }),
    { percent: 50, completed: 2, total: 4, unit: 'tasks' }
  );
});

test('returns zero when there are no tickets or sprints', () => {
  assert.equal(calculateProjectProgress({}).percent, 0);
});

test('uses configured progress bands for ring color', () => {
  assert.equal(projectProgressColor(20), '#ef4444');
  assert.equal(projectProgressColor(50), '#f59e0b');
  assert.equal(projectProgressColor(80), '#22c55e');
});
