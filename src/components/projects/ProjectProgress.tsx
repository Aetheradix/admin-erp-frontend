import React from 'react';
import { Progress, Tooltip } from 'antd';
import { calculateProjectProgress, projectProgressColor } from '@/domain/projects/projectProgress';

interface ProjectProgressProps {
  project?: {
    task_count?: number | null;
    completed_task_count?: number | null;
    cancelled_task_count?: number | null;
    sprint_count?: number | null;
    completed_sprint_count?: number | null;
  };
  completedCount?: number;
  totalCount?: number;
  health?: 'on_track' | 'at_risk' | 'off_track' | string;
  size?: 'small' | 'default';
  showLabel?: boolean;
  className?: string;
}

const HEALTH_COLORS: Record<string, string> = {
  on_track: '#52c41a',
  at_risk: '#faad14',
  off_track: '#ff4d4f',
};

export const ProjectProgress: React.FC<ProjectProgressProps> = ({
  project,
  completedCount = 0,
  totalCount = 0,
  health = 'on_track',
  size = 'default',
  showLabel = true,
  className = '',
}) => {
  const summary = project
    ? calculateProjectProgress(project)
    : {
        percent: totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0,
        completed: completedCount,
        total: totalCount,
        unit: 'tasks' as const,
      };
  const { percent } = summary;
  const strokeColor = project ? projectProgressColor(percent) : HEALTH_COLORS[health] || '#1677ff';
  const tooltipText = `${summary.completed} of ${summary.total} ${summary.unit} done (${percent}%)`;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {showLabel && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Progress</span>
          <span className="font-semibold text-foreground">{percent}%</span>
        </div>
      )}
      <Tooltip title={tooltipText}>
        <span className="inline-flex items-center gap-2" aria-label={`Progress ${percent} percent`}>
          <Progress
            type="circle"
            percent={percent}
            size={size === 'small' ? 32 : 44}
            strokeColor={strokeColor}
            format={(value) => <span className="text-[8px] font-bold">{value}%</span>}
            aria-label={`Progress ${percent} percent`}
          />
          {!showLabel && <span className="text-xs font-semibold">{percent}%</span>}
        </span>
      </Tooltip>
      {showLabel && totalCount > 0 && (
        <div className="text-[10px] text-muted-foreground text-right">
          {summary.completed}/{summary.total} {summary.unit}
        </div>
      )}
    </div>
  );
};
