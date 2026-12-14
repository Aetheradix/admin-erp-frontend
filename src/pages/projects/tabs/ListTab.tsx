import { useState, useMemo } from 'react';
import type { Project, Milestone, ProjectTask } from '@/types/project';
import type { ProjectPhase } from '@/types/phase';
import type { TaskStatus } from '@/types/taskStatus';
import { Target, ShieldCheck, Layers, Plus, GitBranch, Search } from 'lucide-react';
import { Table, Card, Radio, Select, Tag, Space, Button, Input } from 'antd';
import { projectService } from '@/services/projectService';
import { SmartTaskCreateModal } from '../modals/SmartTaskCreateModal';
import { BlockedReasonModal } from '../modals/BlockedReasonModal';
import { TaskDrawer } from '@/components/projects/TaskDrawer';
import { useTaskPermissions } from '@/hooks/useTaskPermissions';
import { useTaskStatusChange } from '../hooks/useTaskStatusChange';
import { buildListTaskColumns } from '../components/listTaskColumns';

interface ListTabProps {
  project: Project;
  milestones: Milestone[];
  tasks: ProjectTask[];
  phases?: ProjectPhase[];
  onTasksUpdated?: () => void;
}

type TreeTaskRow = ProjectTask & { children?: TreeTaskRow[] };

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
    () => (selectedTaskId != null ? (tasks.find((t) => t.id === selectedTaskId) ?? null) : null),
    [tasks, selectedTaskId]
  );
  const [showSmartCreate, setShowSmartCreate] = useState(false);
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null);
  const [createChildContext, setCreateChildContext] = useState<{
    parentId?: number;
    defaultType?: string;
  }>({});
  const [searchText, setSearchText] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');

  const perms = useTaskPermissions(project);
  const isAdvanced = project.mode === 'advanced';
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
    successVerb: 'Status updated to',
  });

  const uniqueAssignees = useMemo(() => {
    const map = new Map<number, string>();
    tasks.forEach((t) => {
      if (t.assignedToId && t.assignedToName) map.set(t.assignedToId, t.assignedToName);
      t.assignees?.forEach((a) => map.set(a.user_id, a.username));
    });
    return Array.from(map.entries()).map(([id, name]) => ({ value: String(id), label: name }));
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchText.toLowerCase().trim();
    return tasks.filter((t) => {
      if (q) {
        const keyMatch = (t.issueKey || `${project.key}-${t.keyNumber}`).toLowerCase().includes(q);
        if (!keyMatch && !t.title.toLowerCase().includes(q)) return false;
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

  const groups = useMemo(() => {
    const result: {
      id: number | string;
      title: string;
      subtitle?: string;
      color?: string;
      tasks: ProjectTask[];
    }[] = [];

    if (groupBy === 'phase') {
      phases.forEach((p) => {
        result.push({
          id: `phase-${p.id}`,
          title: p.name,
          subtitle: `${p.startDate || ''} → ${p.endDate || ''} • Lead: ${p.ownerName || 'Lead'}`,
          color: p.color,
          tasks: filteredTasks.filter((t) => t.phaseId === p.id),
        });
      });
      const unassigned = filteredTasks.filter((t) => !t.phaseId);
      if (unassigned.length > 0) {
        result.push({
          id: 'unassigned-phase',
          title: 'Unassigned Phase',
          subtitle: 'Tasks not yet placed into a project lifecycle phase',
          tasks: unassigned,
        });
      }
    } else if (groupBy === 'milestone') {
      milestones.forEach((m) => {
        result.push({
          id: `milestone-${m.id}`,
          title: m.name,
          subtitle: `Target: ${m.targetDate}${m.requiresSignoff ? ' • Requires Sign-off' : ''}`,
          tasks: filteredTasks.filter((t) => t.milestoneId === m.id),
        });
      });
      const unassigned = filteredTasks.filter((t) => !t.milestoneId);
      if (unassigned.length > 0) {
        result.push({
          id: 'unassigned-milestone',
          title: 'Unassigned Milestone',
          subtitle: 'Tasks without a target milestone',
          tasks: unassigned,
        });
      }
    }
    return result;
  }, [groupBy, phases, milestones, filteredTasks]);

  const tableColumns = buildListTaskColumns({
    projectKey: project.key,
    isAdvanced,
    groupBy,
    phases,
    statuses,
    canChangeStatus: perms.canChangeStatus,
    onStatusChange: (task, status) => handleStatusChange(task, status),
    onAddChild: (parentId, defaultType) => {
      setCreateChildContext({ parentId, defaultType });
      setShowSmartCreate(true);
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <Space align="center" wrap>
          <span className="text-xs font-semibold text-muted">View:</span>
          <Radio.Group
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value)}
            buttonStyle="solid"
            size="small"
          >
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
            className="rounded-xl font-bold text-xs h-8"
          >
            Create Issue
          </Button>
          <span className="text-xs text-muted font-semibold">
            {filteredTasks.length} / {tasks.length} issues
          </span>
        </Space>
      </div>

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
          options={[{ value: 'all', label: 'All Assignees' }, ...uniqueAssignees]}
        />
      </div>

      {groupBy === 'hierarchy' ? (
        <Card
          className="rounded-2xl border-border-subtle bg-surface-subtle overflow-hidden shadow-xs"
          styles={{ body: { padding: 0 } }}
        >
          <Table
            dataSource={hierarchyTree}
            columns={tableColumns}
            rowKey="id"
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
        groups.map((group) => {
          const completedCount = group.tasks.filter((t) => t.status === 'Done').length;
          return (
            <Card
              key={group.id}
              className="rounded-2xl border-border-subtle bg-surface-subtle overflow-hidden shadow-xs"
              styles={{ body: { padding: 0 } }}
            >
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
                          className="text-[10px] font-bold flex items-center gap-1 m-0"
                        >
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
              <Table
                dataSource={group.tasks}
                columns={tableColumns}
                rowKey="id"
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
