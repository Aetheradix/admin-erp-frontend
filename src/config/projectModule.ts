import { CheckCircle2, Clock, Layers, PauseCircle } from 'lucide-react';

export const PROJECT_STATUS_CONFIG = {
  statuses: [
    { value: 'Planning', label: 'Planning', color: 'gold', statColor: '#f59e0b', icon: Layers, overdueTerminal: false },
    { value: 'Active', label: 'Active', color: 'processing', statColor: '#22c55e', icon: Clock, overdueTerminal: false },
    { value: 'On Hold', label: 'On Hold', color: 'warning', statColor: '#8b5cf6', icon: PauseCircle, overdueTerminal: false },
    { value: 'Completed', label: 'Completed', color: 'success', statColor: '#22c55e', icon: CheckCircle2, overdueTerminal: true },
    { value: 'Cancelled', label: 'Cancelled', color: 'default', statColor: '#64748b', icon: CheckCircle2, overdueTerminal: true },
  ],
  rules: {
    planning: 'No sprint has started and no ticket is in progress',
    active: 'A sprint is active or at least one ticket is in progress',
    completed: 'All non-cancelled tickets or all sprints are complete',
    overdue: 'Past due date while incomplete; exposed as an overdue flag',
    manualOverride: ['On Hold', 'Cancelled'],
  },
  colors: { overdue: 'error' },
};

export const normalizeProjectStatus = (status?: string) =>
  String(status || '').toLowerCase().trim().replace(/_/g, ' ');

export const isTerminalProjectStatus = (status?: string) => {
  const normalized = normalizeProjectStatus(status);
  return PROJECT_STATUS_CONFIG.statuses.some(
    (item) => item.overdueTerminal && normalizeProjectStatus(item.value) === normalized
  );
};

export const PROJECT_TEAM_VIEW_CONFIG = {
  label: 'Team Overview',
  views: ['All Tasks', 'Timeline', 'Workload'],
};

export const PROJECT_PERMISSION_KEYS = {
  statusUpdate: 'project.status.update',
  teamViewRead: 'project.team_view.read',
  visibilityManage: 'project.visibility.manage',
  dashboardTasksAll: 'dashboard.tasks.all',
} as const;
