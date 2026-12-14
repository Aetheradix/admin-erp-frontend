import { useCallback } from 'react';
import { message } from 'antd';
import { useCreateTaskRealMutation, useUpdateTaskRealMutation } from '@/store/api/projectApiSlice';
import type { ProjectTask } from '@/types/project';
import type { AssignmentMode } from '../types';

interface UseSmartTaskSubmitOptions {
  projectId: number;
  title: string;
  description: string;
  taskType: string;
  milestoneId: number | null;
  parentTaskId: number | null;
  priority: 'High' | 'Medium' | 'Low';
  status: string;
  startDate: { format: (format: string) => string } | null;
  dueDate: { format: (format: string) => string } | null;
  estimateHours: number;
  storyPoints: number;
  sprintId: number | null;
  isBillable: boolean;
  needsApproval: boolean;
  resolvedAssignees: number[];
  ownerUserId: number | null;
  assignmentMode: AssignmentMode;
  selectedTeamId: number | null;
  advanced: boolean;
  editTask: ProjectTask | null;
  onSuccess: (task?: unknown, started?: boolean) => void;
  onMissingTitle: () => void;
}

export function useSmartTaskSubmit(options: UseSmartTaskSubmitOptions) {
  const [createTaskReal, { isLoading: isCreating }] = useCreateTaskRealMutation();
  const [updateTaskReal, { isLoading: isUpdating }] = useUpdateTaskRealMutation();

  const submitTask = useCallback(
    async (startImmediately = false) => {
      const {
        projectId,
        title,
        description,
        taskType,
        milestoneId,
        parentTaskId,
        priority,
        status,
        startDate,
        dueDate,
        estimateHours,
        storyPoints,
        sprintId,
        isBillable,
        needsApproval,
        resolvedAssignees,
        ownerUserId,
        assignmentMode,
        selectedTeamId,
        advanced,
        editTask,
        onSuccess,
        onMissingTitle,
      } = options;

      if (!title.trim()) {
        message.warning('Give the task a title first.');
        onMissingTitle();
        return;
      }

      const effectiveStatus = startImmediately ? 'In Progress' : status;
      const primaryId = resolvedAssignees[0] ?? null;
      const effectiveOwner = resolvedAssignees.length >= 2 ? (ownerUserId ?? primaryId) : primaryId;
      const payload: Record<string, unknown> = {
        project_id: projectId,
        task_title: title.trim(),
        task_description: description.trim() || undefined,
        task_type: taskType,
        milestone_id: milestoneId || null,
        parent_task_id: parentTaskId || null,
        priority,
        task_status: effectiveStatus,
        start_date: advanced
          ? startDate
            ? startDate.format('YYYY-MM-DD')
            : null
          : dueDate
            ? dueDate.format('YYYY-MM-DD')
            : null,
        due_date: dueDate ? dueDate.format('YYYY-MM-DD') : null,
        estimate_hours: advanced ? estimateHours : 1,
        estimate_points: advanced ? storyPoints : 1,
        sprint_id: advanced ? sprintId || null : null,
        is_billable: advanced ? (isBillable ? 1 : 0) : 1,
        needs_approval: needsApproval ? 1 : 0,
        allocated_to: primaryId,
        owner_user_id: effectiveOwner,
        assignee_ids: resolvedAssignees,
        team_id: assignmentMode === 'team' ? selectedTeamId : null,
        team_ids: assignmentMode === 'team' && selectedTeamId ? [selectedTeamId] : [],
      };

      try {
        let result;
        if (editTask) {
          // Parent is not editable after creation per task rules.
          delete payload.parent_task_id;
          result = await updateTaskReal({ id: editTask.id, data: payload }).unwrap();
          message.success('Task updated');
        } else {
          result = await createTaskReal(payload).unwrap();
          message.success(startImmediately ? 'Task created and started!' : 'Task created!');
        }
        onSuccess(result, startImmediately);
      } catch (err: unknown) {
        const error = err as { data?: { message?: string }; message?: string };
        message.error(error.data?.message || error.message || 'Could not save task');
      }
    },
    [options, createTaskReal, updateTaskReal]
  );

  return { submitTask, isSubmitting: isCreating || isUpdating };
}
