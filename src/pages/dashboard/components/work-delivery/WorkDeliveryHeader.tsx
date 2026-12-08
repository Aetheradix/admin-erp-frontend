import { useNavigate } from 'react-router-dom';
import { Progress } from 'antd';
import { FolderKanban, Plus } from 'lucide-react';

interface WorkDeliveryHeaderProps {
  completedTasks: number;
  totalTasks: number;
  taskCompletionRate: number;
}

export function WorkDeliveryHeader({
  completedTasks,
  totalTasks,
  taskCompletionRate,
}: WorkDeliveryHeaderProps) {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-border-subtle shrink-0">
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className="text-[13px] font-medium text-primary flex items-center gap-1.5">
            <FolderKanban size={13} /> Workspaces &amp; Pulse
          </span>
          <span className="text-muted text-sm">·</span>
          <span className="text-[13px] text-muted">
            {completedTasks} of {totalTasks} tasks complete
          </span>
        </div>
        <h3 className="text-base font-semibold text-foreground m-0">
          Project Delivery &amp; Work Operations
        </h3>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div className="w-32 sm:w-40">
          <div className="flex items-center justify-between text-xs font-medium mb-1">
            <span className="text-muted">Completion</span>
            <span className="text-foreground tabular-nums">{taskCompletionRate}%</span>
          </div>
          <Progress
            percent={taskCompletionRate}
            showInfo={false}
            size="small"
            strokeColor="var(--accent)"
            railColor="var(--bg-toggle-off)"
          />
        </div>

        <button
          type="button"
          onClick={() => navigate('/tasks')}
          className="flex items-center gap-1.5 h-9 px-3 rounded-[10px] bg-background hover:bg-surface-hover text-[13px] font-medium text-foreground border border-border-subtle hover:border-border-strong transition-colors duration-150 cursor-pointer shrink-0"
          title="Create Task">
          <Plus size={14} className="text-primary" />
          <span>Task</span>
        </button>
      </div>
    </div>
  );
}
