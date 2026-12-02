export interface ProjectProgressSource {
  task_count?: number | null;
  completed_task_count?: number | null;
  cancelled_task_count?: number | null;
  sprint_count?: number | null;
  completed_sprint_count?: number | null;
}

export interface ProjectProgressSummary {
  percent: number;
  completed: number;
  total: number;
  unit: 'tasks' | 'sprints';
}

export function calculateProjectProgress(project: ProjectProgressSource): ProjectProgressSummary {
  const sprintTotal = Math.max(0, Number(project.sprint_count) || 0);
  const sprintDone = Math.min(sprintTotal, Math.max(0, Number(project.completed_sprint_count) || 0));
  if (sprintTotal > 0) {
    return {
      percent: Math.round((sprintDone / sprintTotal) * 100),
      completed: sprintDone,
      total: sprintTotal,
      unit: 'sprints',
    };
  }

  const taskTotal = Math.max(0, Number(project.task_count) || 0);
  const cancelled = Math.min(taskTotal, Math.max(0, Number(project.cancelled_task_count) || 0));
  const total = taskTotal - cancelled;
  const completed = Math.min(total, Math.max(0, Number(project.completed_task_count) || 0));
  return {
    percent: total > 0 ? Math.round((completed / total) * 100) : 0,
    completed,
    total,
    unit: 'tasks',
  };
}

export function projectProgressColor(percent: number): string {
  if (percent >= 70) return '#22c55e';
  if (percent >= 35) return '#f59e0b';
  return '#ef4444';
}
