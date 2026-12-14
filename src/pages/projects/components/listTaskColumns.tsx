import { Button, Progress, Select, Space, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { AlertTriangle, CornerDownRight, Lock, Plus, Sparkles, Users } from 'lucide-react';
import type { ProjectTask } from '@/types/project';
import type { ProjectPhase } from '@/types/phase';
import type { TaskStatus } from '@/types/taskStatus';
import { IssueTypeBadge } from '@/components/projects/IssueTypeBadge';
import { ISSUE_TYPE_CONFIG } from '@/components/projects/IssueTypeBadge.constants';
import { getKindLabel } from '@/components/projects/IssueTypeBadge.utils';

interface BuildListColumnsParams {
  projectKey: string;
  isAdvanced: boolean;
  groupBy: 'hierarchy' | 'phase' | 'milestone';
  phases: ProjectPhase[];
  statuses: TaskStatus[];
  canChangeStatus: (task: ProjectTask) => boolean;
  onStatusChange: (task: ProjectTask, newStatus: string) => void;
  onAddChild: (parentId: number, defaultType: string) => void;
}

export function buildListTaskColumns({
  projectKey,
  isAdvanced,
  groupBy,
  phases,
  statuses,
  canChangeStatus,
  onStatusChange,
  onAddChild,
}: BuildListColumnsParams): ColumnsType<ProjectTask> {
  return [
    {
      title: 'Issue',
      key: 'key',
      width: 145,
      render: (_, record) => (
        <Space size={6}>
          <IssueTypeBadge type={record.type} compact advanced={isAdvanced} />
          <span className="font-mono font-bold text-primary text-xs">
            {record.issueKey || `${projectKey}-${record.keyNumber}`}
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
        const pct =
          record.progress ?? Math.round(((record.completedChildCount || 0) / (childCount || 1)) * 100);

        return (
          <Space direction="vertical" size={2}>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-xs text-foreground hover:text-primary transition-colors flex items-center gap-1">
                {record.parentTaskId && groupBy !== 'hierarchy' && (
                  <CornerDownRight size={12} className="text-muted shrink-0" />
                )}
                {record.title}
              </span>
              {record.labels &&
                record.labels.slice(0, 2).map((lbl) => (
                  <Tag key={lbl} className="text-[10px] m-0 rounded">
                    {lbl}
                  </Tag>
                ))}
              {canAddChild && (
                <Tooltip
                  title={`Add ${cfg.allowedChildren.map((c) => getKindLabel(c, isAdvanced)).join(' / ')}`}
                >
                  <Button
                    type="text"
                    size="small"
                    icon={<Plus size={11} />}
                    className="h-5 px-1.5 text-[10px] text-primary hover:bg-primary/10"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddChild(record.id, cfg.allowedChildren[0]);
                    }}
                  >
                    Child
                  </Button>
                </Tooltip>
              )}
            </div>
            {childCount > 0 && (
              <div className="flex items-center gap-2 w-60">
                <Progress percent={pct} size="small" showInfo={false} className="m-0 flex-1" />
                <span className="text-[10px] text-muted whitespace-nowrap">
                  {childCount} {childCount === 1 ? 'task' : 'tasks'} inside · {pct}% done
                </span>
              </div>
            )}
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
          className="font-bold text-[10px] uppercase"
        >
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
                <Tag
                  key={tm.team_id}
                  color="blue"
                  className="m-0 text-[10px] inline-flex items-center gap-1"
                >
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
            disabled={!canChangeStatus(record)}
            value={record.status}
            onChange={(val) => onStatusChange(record, val)}
            className="w-32 text-xs"
            options={statuses.map((s) => ({
              value: s.name,
              disabled:
                s.name === 'In Review' && !record.needs_approval && record.status !== 'In Review',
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
}
