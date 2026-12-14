import { useState } from 'react';
import { message } from 'antd';
import type { ProjectTask } from '@/types/project';
import { projectService } from '@/services/projectService';
import { useUpdateTaskRealMutation } from '@/store/api/projectApiSlice';
import { planTaskStatusTransition } from '@/utils/projectTaskStatus';

interface UseTaskStatusChangeOptions {
  canChangeStatus: (task: ProjectTask) => boolean;
  onTasksUpdated: () => void;
  successVerb?: 'Status updated to' | 'Task moved to';
}

export function useTaskStatusChange({
  canChangeStatus,
  onTasksUpdated,
  successVerb = 'Status updated to',
}: UseTaskStatusChangeOptions) {
  const [updateTaskReal] = useUpdateTaskRealMutation();
  const [blockingTarget, setBlockingTarget] = useState<{
    task: ProjectTask;
    status: string;
  } | null>(null);
  const [blockedReasonInput, setBlockedReasonInput] = useState('');

  const handleStatusChange = async (task: ProjectTask, rawNewStatus: string, reason?: string) => {
    if (!canChangeStatus(task)) {
      message.error('Members can only move their own tasks.');
      return;
    }

    const plan = planTaskStatusTransition(task, rawNewStatus, reason);

    if (plan.kind === 'blocked_by_pending_approval') {
      message.warning('Waiting for approval before Done.');
      return;
    }

    if (plan.kind === 'needs_blocked_reason') {
      setBlockingTarget({ task, status: plan.targetStatus });
      setBlockedReasonInput(task.remark || '');
      return;
    }

    try {
      await updateTaskReal({
        id: task.id,
        data: {
          task_status: plan.backendStatus,
          ...(plan.targetStatus === 'Blocked' ? { blocked_reason: reason?.trim() } : {}),
          ...(plan.leavingBlocked ? { blocked_reason: null } : {}),
          ...plan.approvalPayload,
        },
      }).unwrap();
    } catch (err: unknown) {
      const apiMsg = (err as { data?: { message?: string } })?.data?.message;
      if (apiMsg) {
        message.error(apiMsg);
        return;
      }
    }

    projectService.saveTask({
      id: task.id,
      status: plan.targetStatus,
      ...(plan.targetStatus === 'Blocked'
        ? { remark: reason?.trim() }
        : plan.leavingBlocked
          ? { remark: '' }
          : {}),
    });

    onTasksUpdated();
    if (plan.approvalPayload.approval_status === 'pending') {
      message.info('Sent to In Review for approval before Done.');
    } else {
      message.success(`${successVerb} ${plan.targetStatus}`);
    }
  };

  const closeBlockedModal = () => {
    setBlockingTarget(null);
    setBlockedReasonInput('');
  };

  const confirmBlockedModal = () => {
    if (!blockedReasonInput.trim()) {
      message.error('Please enter a reason why this task is blocked.');
      return;
    }
    if (blockingTarget) {
      handleStatusChange(blockingTarget.task, blockingTarget.status, blockedReasonInput);
    }
    closeBlockedModal();
  };

  return {
    blockingTarget,
    blockedReasonInput,
    setBlockedReasonInput,
    handleStatusChange,
    closeBlockedModal,
    confirmBlockedModal,
  };
}
