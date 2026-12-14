import { useMemo, useState } from 'react';
import { message } from 'antd';
import { projectService } from '@/services/projectService';
import { useGetOrganizationHierarchyQuery } from '@/store/api/organizationApiSlice';
import {
  useUpdateTaskRealMutation,
  useDeleteTaskRealMutation,
  useReassignTaskMutation,
  useGetTaskActivityQuery,
  useGetTaskCommentsQuery,
  useAddTaskCommentMutation,
} from '@/store/api/projectApiSlice';
import type { ResolvedEmployeeOrg } from '../EmployeeSelector';
import type { ProjectTask } from '@/types/project';
import { planTaskStatusTransition } from '@/utils/projectTaskStatus';

interface UseTaskDrawerParams {
  task: ProjectTask | null;
  open: boolean;
  canEdit: boolean;
  onClose: () => void;
  onTaskUpdated?: () => void;
}

export function useTaskDrawer({
  task,
  open,
  canEdit,
  onClose,
  onTaskUpdated,
}: UseTaskDrawerParams) {
  const [updateTaskMutation, { isLoading: isUpdatingTask }] = useUpdateTaskRealMutation();
  const [deleteTaskMutation] = useDeleteTaskRealMutation();
  const [reassignTaskMutation] = useReassignTaskMutation();
  const [addTaskCommentMutation, { isLoading: isAddingComment }] = useAddTaskCommentMutation();

  const sessionKey = `${task?.id ?? 'none'}-${open ? '1' : '0'}`;

  const [activeTab, setActiveTab] = useState('details');
  const [draftSession, setDraftSession] = useState<{
    key: string;
    newComment: string;
    editingTitle: boolean;
    titleValue: string;
    editingDesc: boolean;
    descValue: string;
  }>({
    key: sessionKey,
    newComment: '',
    editingTitle: false,
    titleValue: '',
    editingDesc: false,
    descValue: '',
  });

  const activeDraft =
    draftSession.key === sessionKey
      ? draftSession
      : {
          key: sessionKey,
          newComment: '',
          editingTitle: false,
          titleValue: '',
          editingDesc: false,
          descValue: '',
        };

  const patchDraft = (patch: Partial<Omit<typeof activeDraft, 'key'>>) => {
    setDraftSession({ ...activeDraft, ...patch, key: sessionKey });
  };

  const { data: liveComments = [], isLoading: isLoadingComments } = useGetTaskCommentsQuery(
    task?.id as number,
    { skip: !task?.id || !open }
  );
  const { data: activityLog = [], isLoading: isLoadingActivity } = useGetTaskActivityQuery(
    task?.id as number,
    { skip: !task?.id || activeTab !== 'activity' }
  );
  const { data: orgResponse } = useGetOrganizationHierarchyQuery(undefined, { skip: !open });

  const resolvedOrg = useMemo(() => {
    const assigneeId = task?.assignedToId;
    if (!assigneeId) {
      return {
        reportingManagerName: null as string | null,
        deptHeadName: null as string | null,
        departmentName: null as string | null,
      };
    }

    const flatUsers = orgResponse?.data?.flatUsers ?? [];
    const departments = orgResponse?.data?.departments ?? [];
    const orgUser = flatUsers.find((u) => Number(u.id) === Number(assigneeId));

    const matchedDept = orgUser
      ? departments.find((d) =>
          orgUser.department_id
            ? Number(d.id) === Number(orgUser.department_id)
            : Boolean(
                orgUser.department &&
                d.department_name.toLowerCase().trim() === orgUser.department.toLowerCase().trim()
              )
        )
      : undefined;

    return {
      reportingManagerName: task?.reportingManagerName || orgUser?.reporting_manager_name || null,
      deptHeadName: task?.deptHeadName || matchedDept?.head_name || null,
      departmentName:
        task?.departmentName || matchedDept?.department_name || orgUser?.department || null,
    };
  }, [
    task?.assignedToId,
    task?.reportingManagerName,
    task?.deptHeadName,
    task?.departmentName,
    orgResponse,
  ]);

  const handleStatusChange = async (rawNewStatus: string) => {
    if (!task) return;
    if (!canEdit) {
      message.error('Members can only update their own tasks.');
      return;
    }
    const plan = planTaskStatusTransition(task, rawNewStatus);
    if (plan.kind === 'blocked_by_pending_approval') {
      message.warning('Waiting for approval before Done.');
      return;
    }

    try {
      projectService.saveTask({
        id: task.id,
        status: plan.targetStatus,
        ...(plan.leavingBlocked ? { remark: '' } : {}),
      });
      await updateTaskMutation({
        id: task.id,
        data: {
          task_status: plan.backendStatus,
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
    if (plan.approvalPayload.approval_status === 'pending') {
      message.info('Sent to In Review for approval before Done.');
    } else {
      message.success(`Status updated to "${plan.targetStatus}"`);
    }
    onTaskUpdated?.();
  };

  const handlePriorityChange = async (newPriority: 'High' | 'Medium' | 'Low') => {
    if (!task) return;
    try {
      projectService.saveTask({ id: task.id, priority: newPriority });
      await updateTaskMutation({ id: task.id, data: { priority: newPriority } }).unwrap();
    } catch {
      // offline fallback
    }
    message.success(`Priority updated to "${newPriority}"`);
    onTaskUpdated?.();
  };

  const handleAssigneeChange = async (
    newUserId: number | undefined,
    empMeta?: ResolvedEmployeeOrg
  ) => {
    if (!task) return;
    if (!canEdit) {
      message.error('Members can only update their own tasks.');
      return;
    }

    try {
      if (!newUserId) {
        await reassignTaskMutation({
          id: task.id,
          new_user_id: null,
          new_manager_id: null,
          department_id: null,
          dept_head_id: null,
        }).unwrap();
        message.success('Assignee removed');
      } else {
        await reassignTaskMutation({
          id: task.id,
          new_user_id: newUserId,
          new_manager_id: empMeta?.reportingManagerId ?? null,
          department_id: empMeta?.departmentId ?? null,
          dept_head_id: empMeta?.deptHeadId ?? null,
        }).unwrap();
        message.success(
          empMeta?.userName ? `Task reassigned to ${empMeta.userName}` : 'Task reassigned'
        );
      }
      onTaskUpdated?.();
    } catch (err: unknown) {
      const apiMsg =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to update assignee';
      message.error(apiMsg);
    }
  };

  const handleSaveTitle = async () => {
    if (!task) return;
    const trimmed = activeDraft.titleValue.trim();
    if (!canEdit || !trimmed || trimmed === task.title) {
      patchDraft({ editingTitle: false });
      return;
    }
    try {
      await updateTaskMutation({ id: task.id, data: { task_title: trimmed } }).unwrap();
      projectService.saveTask({ id: task.id, title: trimmed });
      message.success('Title updated');
      patchDraft({ editingTitle: false });
      onTaskUpdated?.();
    } catch (err: unknown) {
      const apiMsg =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to update title';
      message.error(apiMsg);
    }
  };

  const handleSaveDesc = async () => {
    if (!task) return;
    if (!canEdit) {
      patchDraft({ editingDesc: false });
      return;
    }
    try {
      await updateTaskMutation({
        id: task.id,
        data: { task_description: activeDraft.descValue },
      }).unwrap();
      projectService.saveTask({ id: task.id, description: activeDraft.descValue });
      message.success('Description updated');
      patchDraft({ editingDesc: false });
      onTaskUpdated?.();
    } catch (err: unknown) {
      const apiMsg =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to update description';
      message.error(apiMsg);
    }
  };

  const handleAddComment = async () => {
    if (!task) return;
    const trimmed = activeDraft.newComment.trim();
    if (!trimmed) return;
    try {
      await addTaskCommentMutation({ taskId: task.id, comment: trimmed }).unwrap();
      patchDraft({ newComment: '' });
      message.success('Comment added');
      onTaskUpdated?.();
    } catch (err: unknown) {
      const apiMsg =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to add comment';
      message.error(apiMsg);
    }
  };

  const handleDeleteTask = async () => {
    if (!task) return;
    try {
      await deleteTaskMutation(task.id).unwrap();
      projectService.deleteTask(task.id);
      message.success('Task deleted');
      onClose();
      onTaskUpdated?.();
    } catch (err: unknown) {
      const apiMsg =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to delete task';
      message.error(apiMsg);
    }
  };

  return {
    activeTab,
    setActiveTab,
    newComment: activeDraft.newComment,
    setNewComment: (newComment: string) => patchDraft({ newComment }),
    editingTitle: activeDraft.editingTitle,
    setEditingTitle: (editingTitle: boolean) => patchDraft({ editingTitle }),
    titleValue: activeDraft.titleValue,
    setTitleValue: (titleValue: string) => patchDraft({ titleValue }),
    editingDesc: activeDraft.editingDesc,
    setEditingDesc: (editingDesc: boolean) => patchDraft({ editingDesc }),
    descValue: activeDraft.descValue,
    setDescValue: (descValue: string) => patchDraft({ descValue }),
    liveComments,
    isLoadingComments,
    activityLog,
    isLoadingActivity,
    resolvedOrg,
    isUpdatingTask,
    isAddingComment,
    handleStatusChange,
    handlePriorityChange,
    handleAssigneeChange,
    handleSaveTitle,
    handleSaveDesc,
    handleAddComment,
    handleDeleteTask,
  };
}
