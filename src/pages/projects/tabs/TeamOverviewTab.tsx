import { useMemo, useState } from 'react';
import { DatePicker, Empty, Select, Skeleton, Table, Tag, Alert } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { useGetProjectTasksQuery, useGetSprintsQuery, type BackendTask } from '@/store/api/projectApiSlice';
import { PROJECT_TEAM_VIEW_CONFIG } from '@/config/projectModule';
import { StatusTag } from '@/components/projects/StatusTag';
import { projectService } from '@/services/projectService';

const { RangePicker } = DatePicker;

interface TeamOverviewTabProps {
  projectId: number;
}

export function TeamOverviewTab({ projectId }: TeamOverviewTabProps) {
  const [view, setView] = useState(PROJECT_TEAM_VIEW_CONFIG.views[0]);
  const [assignee, setAssignee] = useState<number | undefined>();
  const [priority, setPriority] = useState<string | undefined>();
  const [status, setStatus] = useState<string | undefined>();
  const [sprintId, setSprintId] = useState<number | undefined>();
  const [dateRange, setDateRange] = useState<[string, string] | undefined>();
  const { data: tasks = [], isLoading, isError } = useGetProjectTasksQuery({
    projectId,
    scope: 'team',
    assignedTo: assignee,
    priority,
    status,
    sprintId,
    dateFrom: dateRange?.[0],
    dateTo: dateRange?.[1],
  });
  const { data: sprints = [] } = useGetSprintsQuery(projectId);
  const taskStatuses = projectService.getTaskStatuses(projectId).map((taskStatus) => ({ value: taskStatus.name, label: taskStatus.name }));
  const assignees = useMemo(() => {
    const values = new Map<number, string>();
    tasks.forEach((task) => {
      if (task.allocated_to) values.set(task.allocated_to, task.allocated_to_name || `User ${task.allocated_to}`);
    });
    return [...values].map(([value, label]) => ({ value, label }));
  }, [tasks]);

  const columns: ColumnsType<BackendTask> = [
    { title: 'Task', dataIndex: 'task_title', key: 'task_title' },
    { title: 'Assignee', dataIndex: 'allocated_to_name', key: 'assignee', render: (name) => name || 'Unassigned' },
    { title: 'Priority', dataIndex: 'priority', key: 'priority', render: (value) => value || '—' },
    { title: 'Status', dataIndex: 'task_status', key: 'status', render: (value) => <StatusTag status={value || ''} /> },
    { title: 'Sprint', dataIndex: 'sprint_id', key: 'sprint', render: (value) => sprints.find((sprint) => sprint.id === value)?.name || 'Backlog' },
    { title: 'Due date', dataIndex: 'due_date', key: 'due_date', render: (value) => value ? String(value).slice(0, 10) : '—' },
  ];

  if (isLoading) return <Skeleton active paragraph={{ rows: 5 }} />;
  if (isError) return <Alert type="error" showIcon message="Could not load team tasks" />;

  return (
    <section className="space-y-4" aria-label={PROJECT_TEAM_VIEW_CONFIG.label}>
      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Team view" value={view} onChange={setView} options={PROJECT_TEAM_VIEW_CONFIG.views.map((label) => ({ value: label, label }))} />
        <Select allowClear aria-label="Filter by assignee" placeholder="All assignees" value={assignee} onChange={setAssignee} options={assignees} />
        <Select allowClear aria-label="Filter by priority" placeholder="All priorities" value={priority} onChange={setPriority} options={['High', 'Medium', 'Low'].map((value) => ({ value, label: value }))} />
        <Select allowClear aria-label="Filter by status" placeholder="All statuses" value={status} onChange={setStatus} options={taskStatuses} />
        <Select allowClear aria-label="Filter by sprint" placeholder="All sprints" value={sprintId} onChange={setSprintId} options={sprints.map((sprint) => ({ value: sprint.id, label: sprint.name }))} />
        <RangePicker aria-label="Filter by date range" onChange={(values) => setDateRange(values?.[0] && values[1] ? [dayjs(values[0]).format('YYYY-MM-DD'), dayjs(values[1]).format('YYYY-MM-DD')] : undefined)} />
      </div>
      {view === 'All Tasks' ? (
        <Table rowKey="task_id" dataSource={tasks} columns={columns} pagination={{ pageSize: 10 }} scroll={{ x: 820 }} locale={{ emptyText: <Empty description="No team tasks match these filters" /> }} />
      ) : view === 'Workload' ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[...new Set(tasks.map((task) => task.allocated_to_name || 'Unassigned'))].map((name) => {
            const memberTasks = tasks.filter((task) => (task.allocated_to_name || 'Unassigned') === name);
            return <div key={name} className="rounded-xl border border-border-subtle bg-card p-4"><div className="font-semibold">{name}</div><div className="mt-1 text-sm text-muted">{memberTasks.length} tasks</div></div>;
          })}
          {!tasks.length && <Empty description="No team tasks match these filters" />}
        </div>
      ) : (
        <div className="space-y-2">
          {tasks.length ? tasks.map((task) => <div key={task.task_id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-card p-3"><span className="font-medium">{task.task_title}</span><span className="text-sm text-muted">{task.start_date ? String(task.start_date).slice(0, 10) : 'No start date'} → {task.due_date ? String(task.due_date).slice(0, 10) : 'No due date'}</span><Tag>{task.allocated_to_name || 'Unassigned'}</Tag></div>) : <Empty description="No team tasks match these filters" />}
        </div>
      )}
    </section>
  );
}
