import type { ProjectTask } from '@/types/project';

const BACKEND_TASK_STATUS_MAP: Record<string, string> = {
  Done: 'Completed',
  Completed: 'Completed',
  'In Review': 'In Review',
  Blocked: 'Blocked',
  'In Progress': 'In Progress',
  'To Do': 'Pending',
  Pending: 'Pending',
};

export function toBackendTaskStatus(uiStatus: string): string {
  return BACKEND_TASK_STATUS_MAP[uiStatus] ?? uiStatus;
}

export interface StatusTransitionPlan {
  kind: 'ready' | 'needs_blocked_reason' | 'blocked_by_pending_approval';
  targetStatus: string;
  backendStatus: string;
  approvalPayload: Record<string, unknown>;
  leavingBlocked: boolean;
}

export function planTaskStatusTransition(
  task: ProjectTask,
  rawNewStatus: string,
  reason?: string
): StatusTransitionPlan {
  let targetStatus = rawNewStatus;
  let approvalPayload: Record<string, unknown> = {};

  if (targetStatus === 'Done' && task.needs_approval && task.approvalStatus !== 'approved') {
    if (task.approvalStatus === 'pending') {
      return {
        kind: 'blocked_by_pending_approval',
        targetStatus,
        backendStatus: toBackendTaskStatus(targetStatus),
        approvalPayload,
        leavingBlocked: false,
      };
    }
    targetStatus = 'In Review';
    approvalPayload = { approval_status: 'pending' };
  }

  if (targetStatus === 'Blocked' && !reason?.trim()) {
    return {
      kind: 'needs_blocked_reason',
      targetStatus,
      backendStatus: toBackendTaskStatus(targetStatus),
      approvalPayload,
      leavingBlocked: false,
    };
  }

  return {
    kind: 'ready',
    targetStatus,
    backendStatus: toBackendTaskStatus(targetStatus),
    approvalPayload,
    leavingBlocked: task.status === 'Blocked' && targetStatus !== 'Blocked',
  };
}
