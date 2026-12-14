import { Avatar, Card, Select, Tag, Tooltip } from 'antd';
import { AlertTriangle, CheckSquare, Clock, Sparkles, Users } from 'lucide-react';
import type { ProjectTask } from '@/types/project';
import type { ProjectPhase } from '@/types/phase';
import type { TaskStatus } from '@/types/taskStatus';
import { IssueTypeBadge } from '@/components/projects/IssueTypeBadge';

interface BoardTaskCardProps {
  task: ProjectTask;
  projectKey: string;
  accentColor: string;
  isAdvanced: boolean;
  canDrag: boolean;
  isDragging: boolean;
  taskPhase?: ProjectPhase;
  statuses: TaskStatus[];
  onDragStart: () => void;
  onDragEnd: () => void;
  onSelect: () => void;
  onStatusChange: (status: string) => void;
}

export function BoardTaskCard({
  task,
  projectKey,
  accentColor,
  isAdvanced,
  canDrag,
  isDragging,
  taskPhase,
  statuses,
  onDragStart,
  onDragEnd,
  onSelect,
  onStatusChange,
}: BoardTaskCardProps) {
  return (
    <Card
      hoverable
      draggable={canDrag}
      onDragStart={(e) => {
        onDragStart();
        e.dataTransfer.setData('text/plain', String(task.id));
        e.dataTransfer.effectAllowed = 'move';
      }}
      onDragEnd={onDragEnd}
      onClick={onSelect}
      className={`rounded-xl border-border-subtle bg-background shadow-xs hover:border-primary/50 transition-all cursor-pointer group ${
        isDragging ? 'opacity-50' : ''
      }`}
      styles={{
        body: {
          padding: '12px',
          borderLeft: `4px solid ${accentColor}`,
          borderRadius: '12px',
        },
      }}
    >
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5">
          <IssueTypeBadge type={task.type || 'task'} compact advanced={isAdvanced} />
          <span className="text-[10px] font-mono font-bold text-primary">
            {task.issueKey || `${projectKey}-${task.keyNumber}`}
          </span>
        </div>
        <Tag
          color={
            task.priority === 'High' ? 'red' : task.priority === 'Medium' ? 'gold' : 'default'
          }
          className="font-bold text-[9px] uppercase m-0"
        >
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

      {task.labels && task.labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {task.labels.slice(0, 3).map((label) => (
            <Tag
              key={label}
              bordered={false}
              className="text-[9px] font-semibold m-0 bg-primary/10 text-primary px-1.5 py-0 leading-4"
            >
              {label}
            </Tag>
          ))}
          {task.labels.length > 3 && (
            <Tag
              bordered={false}
              className="text-[9px] m-0 bg-surface-elevated text-muted px-1.5 py-0 leading-4"
            >
              +{task.labels.length - 3}
            </Tag>
          )}
        </div>
      )}

      {taskPhase && (
        <div className="mb-2">
          <Tag
            bordered={false}
            className="text-[9px] font-bold flex items-center gap-1 w-max m-0 bg-surface-elevated text-muted"
          >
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
              {task.subtasks.filter((s) => s.status === 'Done').length}/{task.subtasks.length}
            </span>
          )}
          {task.assignees && task.assignees.length > 0 && (
            <Avatar.Group
              max={{ count: 2, style: { fontSize: 9, width: 18, height: 18, lineHeight: '18px' } }}
              size={18}
            >
              {task.assignees.map((a) => (
                <Tooltip key={a.user_id} title={a.username}>
                  <Avatar
                    size={18}
                    src={a.image_url || undefined}
                    style={{ fontSize: 9, backgroundColor: 'var(--primary)' }}
                  >
                    {(a.username || '?')[0].toUpperCase()}
                  </Avatar>
                </Tooltip>
              ))}
            </Avatar.Group>
          )}
          {task.teamName && (
            <Tooltip title={`Team: ${task.teamName}`}>
              <span className="flex items-center gap-0.5 text-[9px] text-muted bg-surface-elevated px-1 rounded">
                <Users size={9} />
                {task.teamName.slice(0, 8)}
              </span>
            </Tooltip>
          )}
        </div>

        <div onClick={(e) => e.stopPropagation()}>
          <Select
            size="small"
            disabled={!canDrag}
            value={task.status}
            onChange={onStatusChange}
            className="w-28 text-[10px]"
            options={statuses.map((s) => ({
              value: s.name,
              label: s.name,
              disabled:
                s.name === 'In Review' && !task.needs_approval && task.status !== 'In Review',
            }))}
          />
        </div>
      </div>
    </Card>
  );
}
