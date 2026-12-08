import { useNavigate } from 'react-router-dom';
import { Progress, Tag, Tooltip } from 'antd';
import { ArrowUpRight } from 'lucide-react';
import type { Project } from '@/types/models';
import { resolveProjectTagColor } from '../../utils/workDelivery';
import { WorkDeliveryRow } from './WorkDeliveryPrimitives';
import { projectProgressColor } from '@/utils/projectProgress';

export function ProjectRow({ project }: { project: Project }) {
  const navigate = useNavigate();

  return (
    <WorkDeliveryRow onClick={() => navigate(`/projects/${project.id}`)} group>
      <div className="flex items-center gap-3 min-w-0">
        <span
          style={{ backgroundColor: project.color || 'var(--accent)' }}
          className="w-2.5 h-2.5 rounded-full shrink-0"
        />
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors duration-150 m-0">
            {project.title}
          </h4>
          <p className="text-[13px] text-muted flex items-center gap-2 mt-0.5 mb-0 flex-wrap">
            <span className="font-medium text-muted">{project.category || 'Enterprise'}</span>
            <span>·</span>
            <span>{project.tasks || 0} tasks</span>
            {(project.participants ?? 0) > 0 && (
              <>
                <span>·</span>
                <span>{project.participants} team members</span>
              </>
            )}
            {project.endDate && (
              <>
                <span>·</span>
                <span className="text-warning font-medium">Due {project.endDate}</span>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <Tooltip
          title={`${project.progressDone ?? 0} of ${project.progressTotal ?? 0} ${project.progressUnit ?? 'tasks'} done`}
          mouseEnterDelay={0.2}>
          <Progress
            type="circle"
            percent={project.progress ?? 0}
            size={36}
            strokeColor={projectProgressColor(project.progress ?? 0)}
            railColor="var(--bg-toggle-off)"
            format={(value) => <span className="text-[11px] font-semibold">{value}%</span>}
            aria-label={`Progress ${project.progress ?? 0} percent`}
          />
        </Tooltip>
        <Tag
          color={resolveProjectTagColor(project)}
          className="text-xs font-medium border-none m-0 rounded-[6px]">
          {project.value || project.status || 'Active'}
        </Tag>
        <ArrowUpRight
          size={14}
          className="text-muted group-hover:text-foreground transition-colors duration-150"
        />
      </div>
    </WorkDeliveryRow>
  );
}
