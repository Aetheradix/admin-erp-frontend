import { useState, useMemo } from 'react';
import type { Project, ProjectTask, Milestone } from '@/types/project';
import type { ProjectPhase } from '@/types/phase';
import type { TaskStatus } from '@/types/taskStatus';
import { SlidersHorizontal, Plus } from 'lucide-react';
import { Button, Select, Input, Badge, Radio, Space, message, Empty, Alert, Spin } from 'antd';
import { projectService } from '@/services/projectService';
import { StatusSettingsModal } from '../modals/StatusSettingsModal';
import { SmartTaskCreateModal } from '../modals/SmartTaskCreateModal';
import { BlockedReasonModal } from '../modals/BlockedReasonModal';
import { TaskDrawer } from '@/components/projects/TaskDrawer';
import { useCreateTaskRealMutation } from '@/store/api/projectApiSlice';
import { useTaskPermissions } from '@/hooks/useTaskPermissions';
import { useAuth } from '@/hooks/useAuth';
import { toBackendTaskStatus } from '@/utils/projectTaskStatus';
import { useTaskStatusChange } from '../hooks/useTaskStatusChange';
import { BoardTaskCard } from '../components/BoardTaskCard';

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
    () => (selectedTaskId != null ? (tasks.find((t) => t.id === selectedTaskId) ?? null) : null),
    [tasks, selectedTaskId]
  );
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const [showQuickAdd, setShowQuickAdd] = useState<string | null>(null);
  const [quickTitle, setQuickTitle] = useState('');

  const perms = useTaskPermissions(project);
  const isAdvanced = project.mode === 'advanced';
  const [createTaskReal] = useCreateTaskRealMutation();
  const statuses: TaskStatus[] = projectService.getTaskStatuses(project.id);

  const {
    blockingTarget,
    blockedReasonInput,
    setBlockedReasonInput,
    handleStatusChange,
    closeBlockedModal,
    confirmBlockedModal,
  } = useTaskStatusChange({
    canChangeStatus: perms.canChangeStatus,
    onTasksUpdated,
    successVerb: 'Task moved to',
  });

  const filteredTasks = tasks.filter((t) => {
    if (filterPriority !== 'all' && t.priority !== filterPriority) return false;
    if (filterPhase !== 'all' && String(t.phaseId) !== filterPhase) return false;
    return true;
  });

  const handleQuickAdd = async (statusName: string) => {
    if (!quickTitle.trim()) return;
    try {
      await createTaskReal({
        task_title: quickTitle.trim(),
        task_description: quickTitle.trim(),
        project_id: project.id,
        task_status: toBackendTaskStatus(statusName),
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
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Space wrap size="middle">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-muted">Priority:</span>
            <Radio.Group
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              buttonStyle="solid"
              size="small"
            >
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
            className="rounded-xl font-bold text-xs h-9"
          >
            Assign Task
          </Button>

          <Button
            icon={<SlidersHorizontal size={13} className="text-primary" />}
            onClick={() => setShowStatusSettings(true)}
            className="rounded-xl font-bold text-xs h-9"
          >
            Workflow Statuses ({statuses.length})
          </Button>
        </Space>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-8" role="status">
          <Spin tip="Loading your tasks" />
        </div>
      ) : isError ? (
        <Alert type="error" showIcon message="Could not load your tasks" />
      ) : filteredTasks.length === 0 ? (
        <Empty description="No tasks assigned to you" />
      ) : null}

      <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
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
              }`}
            >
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
                      className="font-bold"
                    >
                      Add
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex-1 space-y-2.5 overflow-y-auto custom-scrollbar">
                {colTasks.length === 0 ? (
                  <div className="h-28 flex items-center justify-center border border-dashed border-border-subtle rounded-xl text-xs text-muted/60">
                    No tasks
                  </div>
                ) : (
                  colTasks.map((task) => (
                    <BoardTaskCard
                      key={task.id}
                      task={task}
                      projectKey={project.key}
                      accentColor={statusObj.color}
                      isAdvanced={isAdvanced}
                      canDrag={perms.canChangeStatus(task)}
                      isDragging={draggedTaskId === task.id}
                      taskPhase={phases.find((p) => p.id === task.phaseId)}
                      statuses={statuses}
                      onDragStart={() => setDraggedTaskId(task.id)}
                      onDragEnd={() => {
                        setDraggedTaskId(null);
                        setDragOverCol(null);
                      }}
                      onSelect={() => setSelectedTaskId(task.id)}
                      onStatusChange={(val) => handleStatusChange(task, val)}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      <StatusSettingsModal
        projectId={project.id}
        isOpen={showStatusSettings}
        onClose={() => setShowStatusSettings(false)}
        onStatusUpdated={onTasksUpdated}
      />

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
        onTaskUpdated={onTasksUpdated}
      />

      <BlockedReasonModal
        blockingTarget={blockingTarget}
        reason={blockedReasonInput}
        onReasonChange={setBlockedReasonInput}
        onCancel={closeBlockedModal}
        onConfirm={confirmBlockedModal}
      />
    </div>
  );
}
