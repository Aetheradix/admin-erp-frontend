import type { BackendProject } from '@/store/api/projectApiSlice';
import { isTerminalProjectStatus } from '@/config/projectModule';

export function isOverdueProject(project: BackendProject): boolean {
  const date = project.end_date || project.deadline;
  return Boolean(
    date && new Date(date) < new Date() && !isTerminalProjectStatus(project.project_status)
  );
}
