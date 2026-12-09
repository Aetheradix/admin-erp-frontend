import React, { useState, useMemo, useEffect } from 'react';
import {
  Drawer,
  Space,
  Select,
  Input,
  Button,
  Tabs,
  Timeline,
  Descriptions,
  message,
  Popconfirm,
  Tag,
  Divider,
  Spin,
  Avatar,
  Tooltip,
} from 'antd';
import {
  Calendar,
  Building2,
  ShieldCheck,
  UserCheck,
  Trash2,
  Send,
  User,
  Clock,
  Crown,
  Users,
  Pencil,
} from 'lucide-react';
import { StatusTag } from './StatusTag';
import { PriorityTag } from './PriorityTag';
import { EmployeeSelector, type ResolvedEmployeeOrg } from './EmployeeSelector';
import { IssueTypeBadge } from './IssueTypeBadge';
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
import type { ProjectActivity } from '@/store/api/projectApiSlice';
import type { ProjectTask } from '@/types/project';

const { TextArea } = Input;

interface TaskDrawerProps {
  task: ProjectTask | null;
  open: boolean;
  onClose: () => void;
  onTaskUpdated?: () => void;
  onEditTask?: (task: ProjectTask) => void;
  canEdit?: boolean;
  advanced?: boolean;
}

export const TaskDrawer: React.FC<TaskDrawerProps> = ({
  task,
  open,
  onClose,
  onTaskUpdated,
  onEditTask,
  canEdit = true,
  advanced = true,
}) => {
  const [updateTaskMutation, { isLoading: isUpdatingTask }] = useUpdateTaskRealMutation();
  const [deleteTaskMutation] = useDeleteTaskRealMutation();
  const [reassignTaskMutation] = useReassignTaskMutation();
  const [addTaskCommentMutation, { isLoading: isAddingComment }] = useAddTaskCommentMutation();

  const [activeTab, setActiveTab] = useState('details');
  const [newComment, setNewComment] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState('');
  const [editingDesc, setEditingDesc] = useState(false);
  const [descValue, setDescValue] = useState('');

  useEffect(() => {
    setEditingTitle(false);
    setEditingDesc(false);
    setNewComment('');
  }, [task?.id, open]);

  const { data: liveComments = [], isLoading: isLoadingComments } = useGetTaskCommentsQuery(
    task?.id as number,
    { skip: !task?.id || !open }
  );
  const { data: activityLog = [], isLoading: isLoadingActivity } = useGetTaskActivityQuery(
    task?.id as number,
    { skip: !task?.id || activeTab !== 'activity' }
  );
  const { data: orgResponse } = useGetOrganizationHierarchyQuery(undefined, { skip: !open });

  // Resolve real reporting manager, department head, and department from the assigned employee's org profile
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
      reportingManagerName:
        task?.reportingManagerName || orgUser?.reporting_manager_name || null,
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

  if (!task) return null;

  const currentStatus = task.status;
  const currentPriority = task.priority;

  const handleStatusChange = async (rawNewStatus: string) => {
    if (!canEdit) {
      message.error('Members can only update their own tasks.');
      return;
    }
    let newStatus = rawNewStatus;
    let approvalPayload: Record<string, unknown> = {};
    if (newStatus === 'Done' && task.needs_approval && task.approvalStatus !== 'approved') {
      if (task.approvalStatus === 'pending') {
        message.warning('Waiting for approval before Done.');
        return;
      }
      newStatus = 'In Review';
      approvalPayload = { approval_status: 'pending' };
    }
    const leavingBlocked = task.status === 'Blocked' && newStatus !== 'Blocked';

    try {
      projectService.saveTask({
        id: task.id,
        status: newStatus,
        ...(leavingBlocked ? { remark: '' } : {}),
      });
      // Sync to backend
      const backendStatus =
        newStatus === 'Done' || newStatus === 'Completed'
          ? 'Completed'
          : newStatus === 'In Review'
            ? 'In Review'
            : newStatus === 'Blocked'
              ? 'Blocked'
              : newStatus === 'In Progress'
                ? 'In Progress'
                : newStatus === 'To Do' || newStatus === 'Pending'
                  ? 'Pending'
                  : newStatus;
      await updateTaskMutation({
        id: task.id,
        data: {
          task_status: backendStatus,
          ...(leavingBlocked ? { blocked_reason: null } : {}),
          ...approvalPayload,
        },
      }).unwrap();
    } catch (err: unknown) {
      const apiMsg = (err as { data?: { message?: string } })?.data?.message;
      if (apiMsg) {
        message.error(apiMsg);
        return;
      }
    }
    if (approvalPayload.approval_status === 'pending') {
      message.info('Sent to In Review for approval before Done.');
    } else {
      message.success(`Status updated to "${newStatus}"`);
    }
    if (onTaskUpdated) onTaskUpdated();
  };

  const handlePriorityChange = async (newPriority: 'High' | 'Medium' | 'Low') => {
    try {
      projectService.saveTask({ id: task.id, priority: newPriority });
      await updateTaskMutation({ id: task.id, data: { priority: newPriority } }).unwrap();
    } catch {
      // offline fallback
    }
    message.success(`Priority updated to "${newPriority}"`);
    if (onTaskUpdated) onTaskUpdated();
  };

  const handleAssigneeChange = async (
    newUserId: number | undefined,
    empMeta?: ResolvedEmployeeOrg
  ) => {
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
      if (onTaskUpdated) onTaskUpdated();
    } catch (err: unknown) {
      const apiMsg =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to update assignee';
      message.error(apiMsg);
    }
  };

  const handleSaveTitle = async () => {
    const trimmed = titleValue.trim();
    if (!canEdit || !trimmed || trimmed === task.title) {
      setEditingTitle(false);
      return;
    }
    try {
      await updateTaskMutation({
        id: task.id,
        data: { task_title: trimmed },
      }).unwrap();
      projectService.saveTask({ id: task.id, title: trimmed });
      message.success('Title updated');
      setEditingTitle(false);
      if (onTaskUpdated) onTaskUpdated();
    } catch (err: unknown) {
      const apiMsg =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to update title';
      message.error(apiMsg);
    }
  };

  const handleSaveDesc = async () => {
    if (!canEdit) {
      setEditingDesc(false);
      return;
    }
    try {
      await updateTaskMutation({
        id: task.id,
        data: { task_description: descValue },
      }).unwrap();
      projectService.saveTask({ id: task.id, description: descValue });
      message.success('Description updated');
      setEditingDesc(false);
      if (onTaskUpdated) onTaskUpdated();
    } catch (err: unknown) {
      const apiMsg =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to update description';
      message.error(apiMsg);
    }
  };

  const handleAddComment = async () => {
    const trimmed = newComment.trim();
    if (!trimmed) return;
    try {
      await addTaskCommentMutation({ taskId: task.id, comment: trimmed }).unwrap();
      setNewComment('');
      message.success('Comment added');
      if (onTaskUpdated) onTaskUpdated();
    } catch (err: unknown) {
      const apiMsg =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to add comment';
      message.error(apiMsg);
    }
  };

  const handleDeleteTask = async () => {
    try {
      await deleteTaskMutation(task.id).unwrap();
      projectService.deleteTask(task.id);
      message.success('Task deleted');
      onClose();
      if (onTaskUpdated) onTaskUpdated();
    } catch (err: unknown) {
      const apiMsg =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to delete task';
      message.error(apiMsg);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={640}
      destroyOnClose
      styles={{
        header: { padding: '16px 24px', borderBottom: '1px solid var(--border-subtle, #f0f0f0)' },
        body: { padding: '24px' },
      }}
      title={
        <div className="flex items-center justify-between gap-4 w-full pr-4">
          <div className="flex items-center gap-2">
            <IssueTypeBadge type={task.type || 'task'} compact advanced={advanced} />
            <span className="font-mono text-xs font-bold text-primary px-2 py-0.5 rounded bg-primary/10">
              {task.issueKey || `TSK-${task.id}`}
            </span>
            <StatusTag status={currentStatus} />
          </div>

          <Space size={8}>
            <Select
              size="small"
              disabled={!canEdit}
              value={currentStatus}
              onChange={handleStatusChange}
              className="w-32"
              options={(() => {
                const wfStatuses = projectService.getTaskStatuses(task.projectId ?? undefined);
                const names = wfStatuses.map((s) => s.name);
                if (!names.includes('Blocked')) names.push('Blocked');
                if (currentStatus && !names.includes(currentStatus)) names.unshift(currentStatus);
                return names.map((name) => ({
                  value: name,
                  label: name,
                  disabled: name === 'In Review' && !task.needs_approval && currentStatus !== 'In Review',
                }));
              })()}
            />
            <Select
              size="small"
              disabled={!canEdit}
              value={currentPriority}
              onChange={handlePriorityChange}
              className="w-28"
              options={[
                { value: 'High', label: 'High' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Low', label: 'Low' },
              ]}
            />
          </Space>
        </div>
      }
      extra={
        <Space size={4}>
          {onEditTask && canEdit && (
            <Button
              size="small"
              icon={<Pencil size={13} />}
              onClick={() => onEditTask(task)}
              className="rounded-lg text-xs font-semibold"
            >
              Edit task
            </Button>
          )}
          {canEdit && (
            <Popconfirm
              title="Delete Task"
              description="Are you sure you want to delete this task?"
              onConfirm={handleDeleteTask}
              okText="Delete"
              okButtonProps={{ danger: true }}>
              <Button type="text" danger icon={<Trash2 size={16} />} title="Delete Task" />
            </Popconfirm>
          )}
        </Space>
      }>
      {/* Task Title (Editable) */}
      <div className="mb-6">
        {editingTitle && canEdit ? (
          <Input
            value={titleValue}
            onChange={(e) => setTitleValue(e.target.value)}
            onBlur={handleSaveTitle}
            onPressEnter={handleSaveTitle}
            disabled={isUpdatingTask}
            autoFocus
            className="text-lg font-bold"
          />
        ) : (
          <h2
            onClick={() => {
              if (!canEdit) return;
              setTitleValue(task.title);
              setEditingTitle(true);
            }}
            className={`text-lg font-black text-foreground flex items-center gap-2 ${
              canEdit ? 'cursor-pointer hover:text-primary transition-colors' : ''
            }`}
            title={canEdit ? 'Click to edit title' : undefined}>
            {task.title}
          </h2>
        )}
      </div>

      {/* Tabs: Details, Comments, Audit */}
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'details',
            label: 'Details',
            children: (
              <div className="space-y-6 pt-2">
                {/* Description */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-muted uppercase tracking-wider">
                      Description
                    </span>
                    {!editingDesc && canEdit && (
                      <Button
                        type="link"
                        size="small"
                        onClick={() => {
                          setDescValue(task.description || '');
                          setEditingDesc(true);
                        }}>
                        Edit
                      </Button>
                    )}
                  </div>
                  {editingDesc && canEdit ? (
                    <div>
                      <TextArea
                        rows={4}
                        value={descValue}
                        onChange={(e) => setDescValue(e.target.value)}
                        placeholder="Add a detailed description..."
                        className="rounded-xl"
                      />
                      <div className="flex justify-end gap-2 mt-2">
                        <Button
                          size="small"
                          disabled={isUpdatingTask}
                          onClick={() => setEditingDesc(false)}>
                          Cancel
                        </Button>
                        <Button
                          size="small"
                          type="primary"
                          loading={isUpdatingTask}
                          disabled={isUpdatingTask}
                          onClick={handleSaveDesc}>
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => {
                        if (!canEdit) return;
                        setDescValue(task.description || '');
                        setEditingDesc(true);
                      }}
                      className={`p-3 rounded-xl bg-surface-subtle text-xs text-foreground min-h-[60px] whitespace-pre-wrap ${
                        canEdit ? 'cursor-pointer hover:bg-surface-elevated transition-colors' : ''
                      }`}>
                      {task.description || (
                        <span className="text-muted italic">
                          {canEdit ? 'Click to add description...' : 'No description provided'}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <Divider className="my-2" />

                {/* Ownership & Reporting Hierarchy Chain */}
                <div>
                  <span className="text-xs font-bold text-muted uppercase tracking-wider block mb-3">
                    Assignment &amp; Reporting Structure
                  </span>
                  <div className="p-4 rounded-xl border border-border-subtle bg-surface-subtle space-y-3">
                    {/* Primary Assignee */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-muted flex items-center gap-1.5">
                        <User size={13} className="text-primary" /> Assignee:
                      </span>
                      <div className="w-56">
                        <EmployeeSelector
                          value={task.assignedToId || undefined}
                          fallbackLabel={task.assignedToId ? task.assignedToName : undefined}
                          onChange={handleAssigneeChange}
                          placeholder="Not assigned"
                          disabled={!canEdit}
                          size="small"
                        />
                      </div>
                    </div>

                    {/* Multi-assignees & Team owner line */}
                    {task.assignees && task.assignees.length >= 2 && (
                      <div className="flex items-start justify-between text-xs">
                        <span className="text-muted flex items-center gap-1.5 mt-0.5">
                          <Users size={13} className="text-primary" />
                          {task.teamName ? `Team: ${task.teamName}` : 'Also assigned:'}
                        </span>
                        <div className="flex flex-col items-end gap-1">
                          {task.assignees.map((a) => {
                            const isOwner =
                              task.ownerUserId
                                ? Number(a.user_id) === Number(task.ownerUserId)
                                : Boolean(a.is_primary);
                            return (
                              <span
                                key={a.user_id}
                                className="flex items-center gap-1 font-semibold text-foreground"
                              >
                                <Avatar size={16} src={a.image_url || undefined} className="shrink-0">
                                  {(a.username || '?')[0].toUpperCase()}
                                </Avatar>
                                {a.username}
                                {isOwner && (
                                  <Tooltip title="Accountable owner">
                                    <Crown size={11} className="text-amber-500 cursor-default" />
                                  </Tooltip>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Reporting Manager */}
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted flex items-center gap-1.5">
                        <ShieldCheck size={13} className="text-primary" /> Reporting Manager:
                      </span>
                      {resolvedOrg.reportingManagerName ? (
                        <span className="font-semibold text-foreground">
                          {resolvedOrg.reportingManagerName}
                        </span>
                      ) : (
                        <span className="text-muted">Not assigned</span>
                      )}
                    </div>

                    {/* Department Head */}
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted flex items-center gap-1.5">
                        <UserCheck size={13} className="text-primary" /> Department Head:
                      </span>
                      {resolvedOrg.deptHeadName ? (
                        <span className="font-semibold text-foreground">
                          {resolvedOrg.deptHeadName}
                        </span>
                      ) : (
                        <span className="text-muted">Not assigned</span>
                      )}
                    </div>

                    {/* Department */}
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted flex items-center gap-1.5">
                        <Building2 size={13} className="text-primary" /> Department:
                      </span>
                      {resolvedOrg.departmentName ? (
                        <Tag color="blue" className="m-0 text-xs">
                          {resolvedOrg.departmentName}
                        </Tag>
                      ) : (
                        <span className="text-muted">Not assigned</span>
                      )}
                    </div>
                  </div>
                </div>

                <Divider className="my-2" />

                {/* Dates & Schedule */}
                <Descriptions column={2} size="small" bordered>
                  <Descriptions.Item label="Start Date">
                    <span className="text-xs flex items-center gap-1">
                      <Calendar size={12} className="text-muted" />
                      {task.startDate || 'Not specified'}
                    </span>
                  </Descriptions.Item>
                  <Descriptions.Item label="Due Date">
                    <span className="text-xs flex items-center gap-1 font-semibold text-primary">
                      <Clock size={12} />
                      {task.dueDate || 'No due date'}
                    </span>
                  </Descriptions.Item>
                  <Descriptions.Item label="Priority">
                    <PriorityTag priority={task.priority} />
                  </Descriptions.Item>
                  <Descriptions.Item label="Status">
                    <StatusTag status={task.status} />
                  </Descriptions.Item>
                </Descriptions>
              </div>
            ),
          },
          {
            key: 'comments',
            label: `Comments (${liveComments.length || task.commentCount || 0})`,
            children: (
              <div className="space-y-4 pt-2">
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {isLoadingComments ? (
                    <div className="py-6 flex justify-center">
                      <Spin size="small" />
                    </div>
                  ) : liveComments.length > 0 ? (
                    liveComments.map((c: Record<string, unknown>) => (
                      <div key={String(c.id)} className="p-3 rounded-xl bg-surface-subtle text-xs">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-foreground">
                            {String(c.author_name || c.userName || 'Team Member')}
                          </span>
                          <span className="text-[10px] text-muted">
                            {c.created_at || c.createdAt
                              ? new Date(String(c.created_at || c.createdAt)).toLocaleDateString()
                              : ''}
                          </span>
                        </div>
                        <p className="text-muted-foreground whitespace-pre-wrap">
                          {String(c.comment || c.content || '')}
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-xs text-muted">
                      No comments yet. Start the conversation below.
                    </div>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <TextArea
                    rows={2}
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Write a comment..."
                    className="rounded-xl text-xs"
                    disabled={isAddingComment}
                    onPressEnter={(e) => {
                      if (!e.shiftKey) {
                        e.preventDefault();
                        handleAddComment();
                      }
                    }}
                  />
                  <Button
                    type="primary"
                    icon={<Send size={14} />}
                    loading={isAddingComment}
                    disabled={isAddingComment || !newComment.trim()}
                    onClick={handleAddComment}
                    className="h-auto px-4 rounded-xl"
                  />
                </div>
              </div>
            ),
          },
          {
            key: 'activity',
            label: 'Activity History',
            children: (
              <div className="pt-2">
                {isLoadingActivity ? (
                  <div className="py-8 flex justify-center">
                    <Spin size="small" />
                  </div>
                ) : activityLog.length > 0 ? (
                  <Timeline
                    items={activityLog.map((entry: ProjectActivity) => {
                      const ts = entry.created_at
                        ? new Date(entry.created_at).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '';
                      let summary = entry.action?.replace(/_/g, ' ') ?? 'activity';
                      const nv = entry.new_value
                        ? (() => {
                            try {
                              return typeof entry.new_value === 'string'
                                ? JSON.parse(entry.new_value)
                                : entry.new_value;
                            } catch {
                              return {};
                            }
                          })()
                        : {};
                      const ov = entry.old_value
                        ? (() => {
                            try {
                              return typeof entry.old_value === 'string'
                                ? JSON.parse(entry.old_value)
                                : entry.old_value;
                            } catch {
                              return {};
                            }
                          })()
                        : {};

                      if (entry.action === 'task_created' || entry.action === 'issue_created') {
                        summary = `Created "${nv.task_title || task.title}"`;
                      } else if (entry.action === 'task_status_changed') {
                        summary = `Status changed from ${ov.task_status || '?'} → ${nv.task_status || nv.task_status || '?'}`;
                      } else if (entry.action === 'task_submitted_for_approval') {
                        summary = 'Sent for approval (moved to In Review)';
                      } else if (entry.action === 'task_updated') {
                        summary = 'Task details updated';
                      } else if (entry.action === 'task_reassigned' || entry.action === 'task_handed_to') {
                        summary = 'Assignee changed';
                      } else if (entry.action === 'owner_changed') {
                        summary = 'Accountable owner changed';
                      } else if (entry.action === 'issue_type_changed') {
                        summary = `Type changed from ${ov.task_type || '?'} → ${nv.task_type || '?'}`;
                      } else if (entry.action === 'task_started') {
                        summary = 'Task started (In Progress)';
                      } else if (entry.action === 'project_member_added_via_team') {
                        summary = 'New member(s) added to project via team assignment';
                      }

                      const dotColor =
                        entry.action?.includes('status') || entry.action?.includes('submitted')
                          ? 'orange'
                          : entry.action?.includes('created')
                            ? 'green'
                            : entry.action?.includes('deleted')
                              ? 'red'
                              : 'blue';

                      return {
                        color: dotColor,
                        children: (
                          <div className="text-xs">
                            <div className="font-semibold text-foreground">{summary}</div>
                            <div className="text-muted mt-0.5">
                              by {entry.actor_name || 'System'} · {ts}
                            </div>
                          </div>
                        ),
                      };
                    })}
                  />
                ) : (
                  <div className="text-center py-8 text-xs text-muted">
                    No activity recorded for this task yet.
                  </div>
                )}
              </div>
            ),
          },
        ]}
      />
    </Drawer>
  );
};
