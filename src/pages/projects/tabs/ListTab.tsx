import { useState, useMemo } from 'react';
import type { Project, Milestone, ProjectTask } from '@/types/project';
import type { ProjectPhase } from '@/types/phase';
import type { TaskStatus } from '@/types/taskStatus';
import {
  Target,
  ShieldCheck,
  Layers,
  Sparkles,
  Plus,
  AlertTriangle,
  CornerDownRight,
  GitBranch,
  Search,
  Users,
  Lock,
} from 'lucide-react';
import {
  Table,
  Card,
  Radio,
  Select,
  Tag,
  Space,
  Button,
  Modal,
  Input,
  message,
  Progress,
  Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { projectService } from '@/services/projectService';
import { SmartTaskCreateModal } from '../modals/SmartTaskCreateModal';
import { TaskDrawer } from '@/components/projects/TaskDrawer';
import { IssueTypeBadge, ISSUE_TYPE_CONFIG, getKindLabel } from '@/components/projects/IssueTypeBadge';
import { useUpdateTaskRealMutation } from '@/store/api/projectApiSlice';
import { useTaskPermissions } from '@/hooks/useTaskPermissions';

interface ListTabProps {
  project: Project;
  milestones: Milestone[];
  tasks: ProjectTask[];
  phases?: ProjectPhase[];
  onTasksUpdated?: () => void;
}

export function ListTab({
  project,
  milestones,
  tasks,
  phases = [],
  onTasksUpdated = () => {},
}: ListTabProps) {
  const [groupBy, setGroupBy] = useState<'hierarchy' | 'phase' | 'milestone'>('hierarchy');
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const selectedTask = useMemo(
    () => (selectedTaskId != null ? tasks.find((t) => t.id === selectedTaskId) ?? null : null),
    [tasks, selectedTaskId]
  );
  const [showSmartCreate, setShowSmartCreate] = useState(false);
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null);
  const [createChildContext, setCreateChildContext] = useState<{
    parentId?: number;
    defaultType?: string;
  }>({});
  const [blockingTarget, setBlockingTarget] = useState<{
    task: ProjectTask;
    status: string;
  } | null>(null);
  const [blockedReasonInput, setBlockedReasonInput] = useState('');
  const [searchText, setSearchText] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [updateTaskReal] = useUpdateTaskRealMutation();
  const perms = useTaskPermissions(project);
  const isAdvanced = project.mode === 'advanced';

  const statuses: TaskStatus[] = projectService.getTaskStatuses(project.id);

  const uniqueAssignees = useMemo(() => {
    const map = new Map<number, string>();
    tasks.forEach((t) => {
      if (t.assignedToId && t.assignedToName) map.set(t.assignedToId, t.assignedToName);
      t.assignees?.forEach((a) => map.set(a.user_id, a.username));
    });
    return Array.from(map.entries()).map(([id, name]) => ({ value: String(id), label: name }));
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (searchText.trim()) {
        const q = searchText.toLowerCase();
        const keyMatch = (t.issueKey || `${project.key}-${t.keyNumber}`).toLowerCase().includes(q);
        const titleMatch = t.title.toLowerCase().includes(q);
        if (!keyMatch && !titleMatch) return false;
      }
      if (typeFilter !== 'all' && String(t.type || 'task').toLowerCase() !== typeFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (assigneeFilter !== 'all') {
        const uid = Number(assigneeFilter);
        const matchesPrimary = t.assignedToId === uid || t.assigneeIds?.includes(uid);
        const matchesMulti = t.assignees?.some((a) => a.user_id === uid);
        if (!matchesPrimary && !matchesMulti) return false;
      }
      return true;
    });
  }, [tasks, searchText, typeFilter, statusFilter, priorityFilter, assigneeFilter, project.key]);

  type TreeTaskRow = ProjectTask & { children?: TreeTaskRow[] };

  const hierarchyTree = useMemo((): TreeTaskRow[] => {
    const map = new Map<number, TreeTaskRow>();
    filteredTasks.forEach((t) => map.set(t.id, { ...t, children: [] }));
    const roots: TreeTaskRow[] = [];
    map.forEach((node) => {
      if (node.parentTaskId && map.has(node.parentTaskId)) {
        map.get(node.parentTaskId)!.children!.push(node);
      } else {
        roots.push(node);
      }
    });
    const cleanEmptyChildren = (nodes: TreeTaskRow[]): TreeTaskRow[] =>
      nodes.map((n) => ({
        ...n,
        children: n.children && n.children.length > 0 ? cleanEmptyChildren(n.children) : undefined,
      }));
    return cleanEmptyChildren(roots);
  }, [filteredTasks]);

  const handleStatusChange = async (task: ProjectTask, newStatus: string, reason?: string) => {
    if (!perms.canChangeStatus(task)) {
      message.error('Members can only move their own tasks.');
      return;
    }

    let targetStatus = newStatus;
    let extraPayload: Record<string, unknown> = {};

    // Approval guardrail
    if (targetStatus === 'Done' && task.needs_approval && task.approvalStatus !== 'approved') {
      if (task.approvalStatus === 'pending') {
        message.warning('Waiting for approval before Done.');
        return;
      }
      targetStatus = 'In Review';
      extraPayload = { approval_status: 'pending' };
    }

    if (targetStatus === 'Blocked' && !reason?.trim()) {
      setBlockingTarget({ task, status: targetStatus });
      setBlockedReasonInput(task.remark || '');
      return;
    }

    const leavingBlocked = task.status === 'Blocked' && targetStatus !== 'Blocked';

    try {
      const backendStatus =
        targetStatus === 'Done' || targetStatus === 'Completed'
          ? 'Completed'
          : targetStatus === 'In Review'
            ? 'In Review'
            : targetStatus === 'Blocked'
              ? 'Blocked'
              : targetStatus === 'In Progress'
                ? 'In Progress'
                : targetStatus === 'To Do' || targetStatus === 'Pending'
                  ? 'Pending'
                  : targetStatus;
      await updateTaskReal({
        id: task.id,
        data: {
          task_status: backendStatus,
          ...(targetStatus === 'Blocked' ? { blocked_reason: reason?.trim() } : {}),
          ...(leavingBlocked ? { blocked_reason: null } : {}),
          ...extraPayload,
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
      status: targetStatus,
      ...(targetStatus === 'Blocked' ? { remark: reason?.trim() } : leavingBlocked ? { remark: '' } : {}),
    });
    onTasksUpdated();
    if (extraPayload.approval_status === 'pending') {
      message.info('Sent to In Review for approval.');
    } else {
      message.success(`Status updated to ${targetStatus}`);
    }
  };

  // Grouping logic
  const groups: {
    id: number | string;
    title: string;
    subtitle?: string;
    color?: string;
    tasks: ProjectTask[];
  }[] = [];

  if (groupBy === 'phase') {
    phases.forEach((p) => {
      groups.push({
        id: `phase-${p.id}`,
        title: p.name,
        subtitle: `${p.startDate || ''} → ${p.endDate || ''} • Lead: ${p.ownerName || 'Lead'}`,
        color: p.color,
        tasks: filteredTasks.filter((t) => t.phaseId === p.id),
      });
    });

    const unassignedPhaseTasks = filteredTasks.filter((t) => !t.phaseId);
    if (unassignedPhaseTasks.length > 0) {
      groups.push({
        id: 'unassigned-phase',
        title: 'Unassigned Phase',
        subtitle: 'Tasks not yet placed into a project lifecycle phase',
        tasks: unassignedPhaseTasks,
      });
    }
  } else if (groupBy === 'milestone') {
    milestones.forEach((m) => {
      groups.push({
        id: `milestone-${m.id}`,
        title: m.name,
        subtitle: `Target: ${m.targetDate}${m.requiresSignoff ? ' • Requires Sign-off' : ''}`,
        tasks: filteredTasks.filter((t) => t.milestoneId === m.id),
      });
    });

    const unassignedMilestoneTasks = filteredTasks.filter((t) => !t.milestoneId);
    if (unassignedMilestoneTasks.length > 0) {
      groups.push({
        id: 'unassigned-milestone',
        title: 'Unassigned Milestone',
        subtitle: 'Tasks without a target milestone',
        tasks: unassignedMilestoneTasks,
      });
    }
  }

  const tableColumns: ColumnsType<ProjectTask> = [
    {
      title: 'Issue',
      key: 'key',
      width: 145,
      render: (_, record) => (
        <Space size={6}>
          <IssueTypeBadge type={record.type} compact advanced={isAdvanced} />
          <span className="font-mono font-bold text-primary text-xs">
            {record.issueKey || `${project.key}-${record.keyNumber}`}
          </span>
        </Space>
      ),
    },
    {
      title: 'Title',
      key: 'title',
      render: (_, record) => {
        const cfg = ISSUE_TYPE_CONFIG[String(record.type || 'task').toLowerCase()];
        const canAddChild = (cfg?.allowedChildren?.length || 0) > 0;
        const childCount = record.childCount || 0;
        return (
          <Space direction="vertical" size={2}>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-xs text-foreground hover:text-primary transition-colors flex items-center gap-1">
                {record.parentTaskId && groupBy !== 'hierarchy' && (
                  <CornerDownRight size={12} className="text-muted shrink-0" />
                )}
                {record.title}
              </span>
              {record.labels && record.labels.slice(0, 2).map((lbl) => (
                <Tag key={lbl} className="text-[10px] m-0 rounded">{lbl}</Tag>
              ))}
              {canAddChild && (
                <Tooltip title={`Add ${cfg.allowedChildren.map((c) => getKindLabel(c, isAdvanced)).join(' / ')}`}>
                  <Button
                    type="text"
                    size="small"
                    icon={<Plus size={11} />}
                    className="h-5 px-1.5 text-[10px] text-primary hover:bg-primary/10"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCreateChildContext({
                        parentId: record.id,
                        defaultType: cfg.allowedChildren[0],
                      });
                      setShowSmartCreate(true);
                    }}
                  >
                    Child
                  </Button>
                </Tooltip>
              )}
            </div>
            {childCount > 0 && (() => {
              const pct = record.progress ?? Math.round(((record.completedChildCount || 0) / childCount) * 100);
              return (
                <div className="flex items-center gap-2 w-60">
                  <Progress
                    percent={pct}
                    size="small"
                    showInfo={false}
                    className="m-0 flex-1"
                  />
                  <span className="text-[10px] text-muted whitespace-nowrap">
                    {childCount} {childCount === 1 ? 'task' : 'tasks'} inside · {pct}% done
                  </span>
                </div>
              );
            })()}
            {record.status === 'Blocked' && record.remark && (
              <Tag color="error" className="text-[10px] m-0 flex items-center gap-1 w-max">
                <AlertTriangle size={10} /> {record.remark}
              </Tag>
            )}
            {record.phaseId && groupBy !== 'phase' && (
              <Tag bordered={false} className="text-[10px] m-0 bg-surface-elevated text-muted">
                <Sparkles size={9} className="text-primary inline mr-1" />
                {phases.find((p) => p.id === record.phaseId)?.name}
              </Tag>
            )}
          </Space>
        );
      },
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      width: 100,
      render: (priority: string) => (
        <Tag
          color={priority === 'High' ? 'red' : priority === 'Medium' ? 'gold' : 'default'}
          className="font-bold text-[10px] uppercase">
          {priority}
        </Tag>
      ),
    },
    {
      title: 'Assignee / Teams',
      key: 'assignee',
      width: 190,
      render: (_, record) => (
        <div className="space-y-1">
          <span className="text-xs text-muted block truncate">
            {record.assigneeNames?.join(', ') || 'Unassigned'}
          </span>
          {record.assignedTeams && record.assignedTeams.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {record.assignedTeams.map((tm) => (
                <Tag key={tm.team_id} color="blue" className="m-0 text-[10px] inline-flex items-center gap-1">
                  <Users size={9} /> {tm.team_name}
                </Tag>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Due Date',
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 130,
      render: (due: string, record) => (
        <span className="text-xs text-muted inline-flex items-center gap-1">
          {due || '—'}
          {(record.childCount || 0) > 0 && (
            <Tooltip title="Date span rolled up from child tasks">
              <Lock size={10} className="text-muted/70" />
            </Tooltip>
          )}
        </span>
      ),
    },
    {
      title: 'Duration',
      dataIndex: 'durationDays',
      key: 'durationDays',
      width: 90,
      render: (dur: number) => <span className="text-xs text-muted">{dur}d</span>,
    },
    {
      title: 'Status',
      key: 'status',
      width: 140,
      render: (_, record) => (
        <div onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1">
          <Select
            size="small"
            disabled={!perms.canChangeStatus(record)}
            value={record.status}
            onChange={(val) => handleStatusChange(record, val)}
            className="w-32 text-xs"
            options={statuses.map((s) => ({
              value: s.name,
              disabled: s.name === 'In Review' && !record.needs_approval && record.status !== 'In Review',
              label: (
                <Space size={6}>
                  <span
                    className="w-2 h-2 rounded-full inline-block"
                    style={{ backgroundColor: s.color }}
                  />
                  <span>{s.name}</span>
                </Space>
              ),
            }))}
          />
          {(record.childCount || 0) > 0 && (
            <Tooltip title="Progress rolled up from child tasks">
              <Lock size={10} className="text-muted/70" />
            </Tooltip>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Grouping & Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <Space align="center" wrap>
          <span className="text-xs font-semibold text-muted">View:</span>
          <Radio.Group
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value)}
            buttonStyle="solid"
            size="small">
            <Radio.Button value="hierarchy">
              <Space orientation="horizontal" size={4}>
                <GitBranch size={12} />
                <span>Issue Hierarchy</span>
              </Space>
            </Radio.Button>
            <Radio.Button value="phase">
              <Space orientation="horizontal" size={4}>
                <Layers size={12} />
                <span>Project Phase</span>
              </Space>
            </Radio.Button>
            <Radio.Button value="milestone">
              <Space orientation="horizontal" size={4}>
                <Target size={12} />
                <span>Milestone</span>
              </Space>
            </Radio.Button>
          </Radio.Group>
        </Space>

        <Space wrap>
          <Button
            type="primary"
            icon={<Plus size={13} />}
            onClick={() => {
              setCreateChildContext({});
              setShowSmartCreate(true);
            }}
            className="rounded-xl font-bold text-xs h-8">
            Create Issue
          </Button>
          <span className="text-xs text-muted font-semibold">
            {filteredTasks.length} / {tasks.length} issues
          </span>
        </Space>
      </div>

      {/* Jira-Style Search & Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          allowClear
          prefix={<Search size={13} className="text-muted" />}
          placeholder="Search by key or title..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          className="w-56 text-xs"
          size="small"
        />
        <Select
          size="small"
          value={typeFilter}
          onChange={setTypeFilter}
          className="w-32 text-xs"
          options={[
            { value: 'all', label: 'All Types' },
            { value: 'epic', label: 'Epic' },
            { value: 'story', label: 'Story' },
            { value: 'task', label: 'Task' },
            { value: 'bug', label: 'Bug' },
            { value: 'subtask', label: 'Subtask' },
          ]}
        />
        <Select
          size="small"
          value={statusFilter}
          onChange={setStatusFilter}
          className="w-36 text-xs"
          options={[
            { value: 'all', label: 'All Statuses' },
            ...statuses.map((s) => ({ value: s.name, label: s.name })),
          ]}
        />
        <Select
          size="small"
          value={priorityFilter}
          onChange={setPriorityFilter}
          className="w-32 text-xs"
          options={[
            { value: 'all', label: 'All Priorities' },
            { value: 'High', label: 'High' },
            { value: 'Medium', label: 'Medium' },
            { value: 'Low', label: 'Low' },
          ]}
        />
        <Select
          size="small"
          value={assigneeFilter}
          onChange={setAssigneeFilter}
          className="w-40 text-xs"
          options={[
            { value: 'all', label: 'All Assignees' },
            ...uniqueAssignees,
          ]}
        />
      </div>

      {/* Hierarchy View (Expandable/Collapsible Tree Table) */}
      {groupBy === 'hierarchy' ? (
        <Card
          className="rounded-2xl border-border-subtle bg-surface-subtle overflow-hidden shadow-xs"
          styles={{ body: { padding: 0 } }}>
          <Table
            dataSource={hierarchyTree}
            columns={tableColumns}
            rowKey="id"
            scroll={{ x: 900 }}
            pagination={false}
            size="middle"
            expandable={{ defaultExpandAllRows: true }}
            onRow={(record) => ({
              onClick: () => setSelectedTaskId(record.id),
              className: 'cursor-pointer hover:bg-surface-elevated transition-colors',
            })}
          />
        </Card>
      ) : (
        /* Render Groups with Ant Design Table */
        groups.map((group) => {
          const completedCount = group.tasks.filter((t) => t.status === 'Done').length;

          return (
            <Card
              key={group.id}
              className="rounded-2xl border-border-subtle bg-surface-subtle overflow-hidden shadow-xs"
              styles={{ body: { padding: 0 } }}>
              {/* Group Header */}
              <div className="p-4 bg-surface-elevated/40 border-b border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <Space size={10}>
                  {groupBy === 'phase' ? (
                    <span
                      className="w-3 h-3 rounded-full inline-block shrink-0"
                      style={{ backgroundColor: group.color || '#3b82f6' }}
                    />
                  ) : (
                    <Target size={16} className="text-primary shrink-0" />
                  )}

                  <div>
                    <Space size={8}>
                      <span className="text-xs font-black text-foreground">{group.title}</span>
                      {group.subtitle?.includes('Sign-off') && (
                        <Tag
                          color="purple"
                          className="text-[10px] font-bold flex items-center gap-1 m-0">
                          <ShieldCheck size={11} /> Requires Sign-off
                        </Tag>
                      )}
                    </Space>
                    {group.subtitle && (
                      <span className="text-[11px] text-muted block">{group.subtitle}</span>
                    )}
                  </div>
                </Space>

                <Tag color="default" className="font-bold text-xs m-0">
                  {completedCount} / {group.tasks.length} Done
                </Tag>
              </div>

              {/* Ant Design Task Table */}
              <Table
                dataSource={group.tasks}
                columns={tableColumns}
                rowKey="id"
                scroll={{ x: 900 }}
                pagination={false}
                size="middle"
                onRow={(record) => ({
                  onClick: () => setSelectedTaskId(record.id),
                  className: 'cursor-pointer hover:bg-surface-elevated transition-colors',
                })}
              />
            </Card>
          );
        })
      )}

      {/* Right-Side Task Detail Drawer */}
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
        defaultParentTaskId={createChildContext.parentId}
        defaultIssueType={createChildContext.defaultType}
        onClose={() => {
          setShowSmartCreate(false);
          setEditingTask(null);
          setCreateChildContext({});
        }}
        onSuccess={(savedTask, started) => {
          setShowSmartCreate(false);
          setEditingTask(null);
          setCreateChildContext({});
          onTasksUpdated();
          const newId = (savedTask as { task_id?: number } | undefined)?.task_id;
          if (started && newId) {
            setSelectedTaskId(newId);
          }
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
