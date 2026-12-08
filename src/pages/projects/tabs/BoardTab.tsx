import { useState, useMemo } from 'react';
import type { Project, ProjectTask, Milestone } from '@/types/project';
import type { ProjectPhase } from '@/types/phase';
import type { TaskStatus } from '@/types/taskStatus';
import { Clock, SlidersHorizontal, Plus, Sparkles, CheckSquare, AlertTriangle, Users } from 'lucide-react';
import { Button, Select, Tag, Card, Input, Badge, Radio, Space, Modal, message, Tooltip, Avatar, Empty, Alert, Spin } from 'antd';
import { projectService } from '@/services/projectService';
import { StatusSettingsModal } from '../modals/StatusSettingsModal';
import { SmartTaskCreateModal } from '../modals/SmartTaskCreateModal';
import { TaskDrawer } from '@/components/projects/TaskDrawer';
import { IssueTypeBadge } from '@/components/projects/IssueTypeBadge';
import { useCreateTaskRealMutation, useUpdateTaskRealMutation } from '@/store/api/projectApiSlice';
import { useTaskPermissions } from '@/hooks/useTaskPermissions';
import { useAuth } from '@/hooks/useAuth';

interface BoardTabProps {
  project: Project;
  tasks: ProjectTask[];
  phases?: ProjectPhase[];
  milestones?: Milestone[];
  onTasksUpdated: () => void;
  isLoading?: boolean;
  isError?: boolean;
}

export function BoardTab({
  project,
  tasks,
  phases = [],
  milestones: _milestones = [],
  onTasksUpdated,
  isLoading = false,
  isError = false,
}: BoardTabProps) {
  const { user } = useAuth();
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterPhase, setFilterPhase] = useState<string>('all');
  const [showStatusSettings, setShowStatusSettings] = useState(false);
  const [showSmartCreate, setShowSmartCreate] = useState(false);
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const selectedTask = useMemo(
    () => (selectedTaskId != null ? tasks.find((t) => t.id === selectedTaskId) ?? null : null),
    [tasks, selectedTaskId]
  );
  const [blockingTarget, setBlockingTarget] = useState<{
    task: ProjectTask;
    status: string;
  } | null>(null);
  const [blockedReasonInput, setBlockedReasonInput] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  const perms = useTaskPermissions(project);
  const isAdvanced = project.mode === 'advanced';

  const [createTaskReal] = useCreateTaskRealMutation();
  const [updateTaskReal] = useUpdateTaskRealMutation();

  // Quick Add Task state
  const [showQuickAdd, setShowQuickAdd] = useState<string | null>(null);
  const [quickTitle, setQuickTitle] = useState('');

  const statuses: TaskStatus[] = projectService.getTaskStatuses(project.id);

  const filteredTasks = tasks.filter((t) => {
    if (filterPriority !== 'all' && t.priority !== filterPriority) return false;
    if (filterPhase !== 'all' && String(t.phaseId) !== filterPhase) return false;
    return true;
  });

  const handleStatusChange = async (task: ProjectTask, rawNewStatus: string, reason?: string) => {
    if (!perms.canChangeStatus(task)) {
      message.error('Members can only move their own tasks.');
      return;
    }

    let newStatus = rawNewStatus;
    let approvalPayload: Record<string, unknown> = {};

    // Approval guardrail (Spec A6)
    if (newStatus === 'Done' && task.needs_approval && task.approvalStatus !== 'approved') {
      if (task.approvalStatus === 'pending') {
        message.warning('Waiting for approval before Done.');
        return;
      }
      newStatus = 'In Review';
      approvalPayload = { approval_status: 'pending' };
    }

    if (newStatus === 'Blocked' && !reason?.trim()) {
      setBlockingTarget({ task, status: newStatus });
      setBlockedReasonInput(task.remark || '');
      return;
    }

    const leavingBlocked = task.status === 'Blocked' && newStatus !== 'Blocked';

    try {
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
      await updateTaskReal({
        id: task.id,
        data: {
          task_status: backendStatus,
          ...(newStatus === 'Blocked' ? { blocked_reason: reason?.trim() } : {}),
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
    projectService.saveTask({
      id: task.id,
      status: newStatus,
      ...(newStatus === 'Blocked' ? { remark: reason?.trim() } : leavingBlocked ? { remark: '' } : {}),
    });
    onTasksUpdated();
    if (approvalPayload.approval_status === 'pending') {
      message.info('Sent to In Review for approval before Done.');
    } else {
      message.success(`Task moved to ${newStatus}`);
    }
  };

  const handleQuickAdd = async (statusName: string) => {
    if (!quickTitle.trim()) return;
    try {
      const backendStatus =
        statusName === 'Done' || statusName === 'Completed'
          ? 'Completed'
          : statusName === 'In Review'
            ? 'In Review'
            : statusName === 'Blocked'
              ? 'Blocked'
              : statusName === 'In Progress'
                ? 'In Progress'
                : statusName === 'To Do' || statusName === 'Pending'
                  ? 'Pending'
                  : statusName;
      await createTaskReal({
        task_title: quickTitle.trim(),
        task_description: quickTitle.trim(),
        project_id: project.id,
        task_status: backendStatus,
        priority: 'Medium',
        ...(user?.id
          ? {
              allocated_to: Number(user.id),
              owner_user_id: Number(user.id),
              assignee_ids: [Number(user.id)],
            }
          : {}),
      }).unwrap();
    } catch {
      // offline fallback
      projectService.saveTask({
        projectId: project.id,
        title: quickTitle.trim(),
        status: statusName,
        priority: 'Medium',
        durationDays: 3,
        estimatePoints: 3,
        estimateMinutes: 720,
      });
    }
    setQuickTitle('');
    setShowQuickAdd(null);
    onTasksUpdated();
    message.success('Task created');
  };

  return (
    <div className="min-w-0 space-y-4">
      {/* Top Filter and Configuration Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Space wrap size="middle">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-muted">Priority:</span>
            <Radio.Group
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              buttonStyle="solid"
              size="small">
              <Radio.Button value="all">All</Radio.Button>
              <Radio.Button value="High">High</Radio.Button>
              <Radio.Button value="Medium">Medium</Radio.Button>
              <Radio.Button value="Low">Low</Radio.Button>
            </Radio.Group>
          </div>

          {phases.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-muted">Phase:</span>
              <Select
                value={filterPhase}
                onChange={setFilterPhase}
                size="small"
                className="w-40"
                options={[
                  { value: 'all', label: 'All Phases' },
                  ...phases.map((ph) => ({ value: String(ph.id), label: ph.name })),
                ]}
              />
            </div>
          )}
        </Space>

        <Space wrap>
          <Button
            type="primary"
            icon={<Plus size={13} />}
            onClick={() => setShowSmartCreate(true)}
            className="rounded-xl font-bold text-xs h-9">
            Assign Task
          </Button>

          <Button
            icon={<SlidersHorizontal size={13} className="text-primary" />}
            onClick={() => setShowStatusSettings(true)}
            className="rounded-xl font-bold text-xs h-9">
            Workflow Statuses ({statuses.length})
          </Button>
        </Space>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-8" role="status"><Spin tip="Loading your tasks" /></div>
      ) : isError ? (
        <Alert type="error" showIcon message="Could not load your tasks" />
      ) : filteredTasks.length === 0 ? (
        <Empty description="No tasks assigned to you" />
      ) : null}

      {/* Dynamic Kanban Board Columns */}
      <div className="flex max-w-full touch-pan-x gap-4 overflow-x-auto pb-4 custom-scrollbar">
        {statuses.map((statusObj) => {
          const colTasks = filteredTasks.filter((t) => t.status === statusObj.name);

          const isDropTarget = dragOverCol === statusObj.name;
          return (
            <div
              key={statusObj.id}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverCol !== statusObj.name) setDragOverCol(statusObj.name);
              }}
              onDragLeave={() => {
                if (dragOverCol === statusObj.name) setDragOverCol(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverCol(null);
                const droppedId = draggedTaskId ?? Number(e.dataTransfer.getData('text/plain'));
                setDraggedTaskId(null);
                if (!droppedId) return;
                const draggedTask = tasks.find((t) => t.id === droppedId);
                if (draggedTask && draggedTask.status !== statusObj.name) {
                  handleStatusChange(draggedTask, statusObj.name);
                }
              }}
              className={`flex flex-col rounded-2xl border p-3 min-w-70 w-75 shrink-0 min-h-130 transition-colors ${
                isDropTarget
                  ? 'bg-primary/5 border-primary border-dashed'
                  : 'bg-surface-subtle/50 border-border-subtle'
              }`}>
              {/* Column Header */}
              <div className="flex items-center justify-between px-1.5 py-1.5 mb-2">
                <Space size={6}>
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: statusObj.color }}
                  />
                  <span className="text-xs font-black text-foreground">{statusObj.name}</span>
                  <Badge
                    count={colTasks.length}
                    style={{
                      backgroundColor: 'var(--surface-elevated, #f1f5f9)',
                      color: 'var(--muted, #64748b)',
                      boxShadow: 'none',
                    }}
                  />
                </Space>

                <Button
                  size="small"
                  type="text"
                  icon={<Plus size={14} />}
                  onClick={() => setShowQuickAdd(statusObj.name)}
                />
              </div>

              {/* Quick Add Form inside column */}
              {showQuickAdd === statusObj.name && (
                <div className="p-2.5 mb-2.5 bg-background border border-primary/40 rounded-xl space-y-2 animate-in fade-in">
                  <Input
                    size="small"
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    placeholder="Task title..."
                    autoFocus
                    onPressEnter={() => handleQuickAdd(statusObj.name)}
                    className="rounded-lg"
                  />
                  <div className="flex justify-end gap-1.5">
                    <Button size="small" type="text" onClick={() => setShowQuickAdd(null)}>
                      Cancel
                    </Button>
                    <Button
                      size="small"
                      type="primary"
                      onClick={() => handleQuickAdd(statusObj.name)}
                      className="font-bold">
                      Add
                    </Button>
                  </div>
                </div>
              )}

              {/* Task Cards List */}
              <div className="flex-1 space-y-2.5 overflow-y-auto custom-scrollbar">
                {colTasks.length === 0 ? (
                  <div className="h-28 flex items-center justify-center border border-dashed border-border-subtle rounded-xl text-xs text-muted/60">
                    No tasks
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const taskPhase = phases.find((p) => p.id === task.phaseId);

                    return (
                      <Card
                        key={task.id}
                        hoverable
                        draggable={perms.canChangeStatus(task)}
                        onDragStart={(e) => {
                          setDraggedTaskId(task.id);
                          e.dataTransfer.setData('text/plain', String(task.id));
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverCol(null);
                        }}
                        onClick={() => setSelectedTaskId(task.id)}
                        className={`rounded-xl border-border-subtle bg-background shadow-xs hover:border-primary/50 transition-all cursor-pointer group ${
                          draggedTaskId === task.id ? 'opacity-50' : ''
                        }`}
                        styles={{
                          body: {
                            padding: '12px',
                            borderLeft: `4px solid ${statusObj.color}`,
                            borderRadius: '12px',
                          },
                        }}>
                        {/* Top row: Issue type badge + Key + Priority */}
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <IssueTypeBadge type={task.type || 'task'} compact advanced={isAdvanced} />
                            <span className="text-[10px] font-mono font-bold text-primary">
                              {task.issueKey || `${project.key}-${task.keyNumber}`}
                            </span>
                          </div>
                          <Tag
                            color={
                              task.priority === 'High'
                                ? 'red'
                                : task.priority === 'Medium'
                                  ? 'gold'
                                  : 'default'
                            }
                            className="font-bold text-[9px] uppercase m-0">
                            {task.priority}
                          </Tag>
                        </div>

                        <h4 className="text-xs font-bold text-foreground line-clamp-2 leading-tight mb-2 group-hover:text-primary transition-colors">
                          {task.title}
                        </h4>

                        {task.status === 'Blocked' && task.remark && (
                          <div className="mb-2 px-2 py-1 rounded bg-red-500/10 border border-red-500/20 text-[10px] text-red-500 flex items-center gap-1">
                            <AlertTriangle size={10} className="shrink-0" />
                            <span className="truncate">{task.remark}</span>
                          </div>
                        )}

                        {/* Labels */}
                        {task.labels && task.labels.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-2">
                            {task.labels.slice(0, 3).map((label) => (
                              <Tag
                                key={label}
                                bordered={false}
                                className="text-[9px] font-semibold m-0 bg-primary/10 text-primary px-1.5 py-0 leading-4">
                                {label}
                              </Tag>
                            ))}
                            {task.labels.length > 3 && (
                              <Tag bordered={false} className="text-[9px] m-0 bg-surface-elevated text-muted px-1.5 py-0 leading-4">
                                +{task.labels.length - 3}
                              </Tag>
                            )}
                          </div>
                        )}

                        {taskPhase && (
                          <div className="mb-2">
                            <Tag
                              bordered={false}
                              className="text-[9px] font-bold flex items-center gap-1 w-max m-0 bg-surface-elevated text-muted">
                              <Sparkles size={10} className="text-primary" />
                              {taskPhase.name}
                            </Tag>
                          </div>
                        )}

                        <div className="flex items-center justify-between text-[11px] text-muted pt-2 border-t border-border-subtle">
                          <div className="flex items-center gap-2">
                            <span className="flex items-center gap-1">
                              <Clock size={11} />
                              {task.durationDays}d
                            </span>
                            {task.subtasks && task.subtasks.length > 0 && (
                              <span className="flex items-center gap-0.5 text-[10px]">
                                <CheckSquare size={10} />
                                {task.subtasks.filter((s) => s.status === 'Done').length}/
                                {task.subtasks.length}
                              </span>
                            )}
                            {/* Multi-assignees avatars */}
                            {task.assignees && task.assignees.length > 0 && (
                              <Avatar.Group
                                max={{ count: 2, style: { fontSize: 9, width: 18, height: 18, lineHeight: '18px' } }}
                                size={18}>
                                {task.assignees.map((a) => (
                                  <Tooltip key={a.user_id} title={a.username}>
                                    <Avatar
                                      size={18}
                                      src={a.image_url || undefined}
                                      style={{ fontSize: 9, backgroundColor: 'var(--primary)' }}>
                                      {(a.username || '?')[0].toUpperCase()}
                                    </Avatar>
                                  </Tooltip>
                                ))}
                              </Avatar.Group>
                            )}
                            {/* Team badge */}
                            {task.teamName && (
                              <Tooltip title={`Team: ${task.teamName}`}>
                                <span className="flex items-center gap-0.5 text-[9px] text-muted bg-surface-elevated px-1 rounded">
                                  <Users size={9} />
                                  {task.teamName.slice(0, 8)}
                                </span>
                              </Tooltip>
                            )}
                          </div>

                          {/* Quick Status Select */}
                          <div onClick={(e) => e.stopPropagation()}>
                            <Select
                              size="small"
                              disabled={!perms.canChangeStatus(task)}
                              value={task.status}
                              onChange={(val) => handleStatusChange(task, val)}
                              className="w-28 text-[10px]"
                              options={statuses.map((s) => ({
                                value: s.name,
                                label: s.name,
                                disabled: s.name === 'In Review' && !task.needs_approval && task.status !== 'In Review',
                              }))}
                            />
                          </div>
                        </div>
                      </Card>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Status Workflow Settings Modal */}
      <StatusSettingsModal
        projectId={project.id}
        isOpen={showStatusSettings}
        onClose={() => setShowStatusSettings(false)}
        onStatusUpdated={onTasksUpdated}
      />

      {/* Smart Task Assignment Modal */}
      <SmartTaskCreateModal
        visible={showSmartCreate}
        projectId={project.id}
        projectKey={project.key}
        phases={phases}
        tasks={tasks}
        projectMembers={project.members}
        advanced={isAdvanced}
        canManageMembers={perms.canManageMembers}
        editTask={editingTask}
        onClose={() => {
          setShowSmartCreate(false);
          setEditingTask(null);
        }}
        onSuccess={(savedTask, started) => {
          setShowSmartCreate(false);
          setEditingTask(null);
          onTasksUpdated();
          const newId = (savedTask as { task_id?: number } | undefined)?.task_id;
          if (started && newId) {
            setSelectedTaskId(newId);
          }
        }}
      />

      {/* Right-Side Task Details Drawer */}
      <TaskDrawer
        task={selectedTask}
        open={Boolean(selectedTask)}
        advanced={isAdvanced}
        canEdit={selectedTask ? perms.canEdit(selectedTask) : false}
        onEditTask={(t) => {
          setSelectedTaskId(null);
          setEditingTask(t);
          setShowSmartCreate(true);
        }}
        onClose={() => setSelectedTaskId(null)}
        onTaskUpdated={() => {
          onTasksUpdated();
        }}
      />

      {/* Mandatory Blocked Reason Modal */}
      <Modal
        title="Blocked Reason Required"
        open={Boolean(blockingTarget)}
        onCancel={() => {
          setBlockingTarget(null);
          setBlockedReasonInput('');
        }}
        onOk={() => {
          if (!blockedReasonInput.trim()) {
            message.error('Please enter a reason why this task is blocked.');
            return;
          }
          if (blockingTarget) {
            handleStatusChange(blockingTarget.task, blockingTarget.status, blockedReasonInput);
          }
          setBlockingTarget(null);
          setBlockedReasonInput('');
        }}
        okText="Confirm Blocked"
        okButtonProps={{ danger: true }}>
        <p className="text-xs text-muted mb-2">
          Explain what is blocking <strong>{blockingTarget?.task.title}</strong>:
        </p>
        <Input.TextArea
          rows={3}
          value={blockedReasonInput}
          onChange={(e) => setBlockedReasonInput(e.target.value)}
          placeholder="e.g. Waiting for API credentials from client..."
        />
      </Modal>
    </div>
  );
}
