import { Button, Select, Space, Tag } from 'antd';
import { ArrowLeft, EyeOff, Play, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Project } from '@/types/project';
import { StatusTag } from '@/components/projects/StatusTag';
import { AssigneeAvatar } from '@/components/projects/AssigneeAvatar';
import { PROJECT_STATUS_CONFIG, normalizeProjectStatus } from '@/config/projectModule';

interface ProjectDetailHeaderProps {
  project: Project;
  isHidden?: boolean;
  isAdvancedMode: boolean;
  canChangeStatus: boolean;
  isUpdatingStatus: boolean;
  canCreateTask: boolean;
  doneDocsCount: number;
  activeDocsCount: number;
  overdueDocsCount: number;
  onStatusChange: (status: string) => void;
  onToggleMode: () => void;
  onOpenTab: (tab: string) => void;
  onStartProject: () => void;
  onOpenCreateTask: () => void;
}

const HEALTH_TAG_MAP: Record<string, { color: string; label: string }> = {
  on_track: { color: 'green', label: 'On track' },
  at_risk: { color: 'gold', label: 'At risk' },
};

export function ProjectDetailHeader({
  project,
  isHidden,
  isAdvancedMode,
  canChangeStatus,
  isUpdatingStatus,
  canCreateTask,
  doneDocsCount,
  activeDocsCount,
  overdueDocsCount,
  onStatusChange,
  onToggleMode,
  onOpenTab,
  onStartProject,
  onOpenCreateTask,
}: ProjectDetailHeaderProps) {
  const navigate = useNavigate();
  const healthMeta = HEALTH_TAG_MAP[project.health] ?? { color: 'red', label: 'Off track' };
  const currentStatusOptionValue =
    PROJECT_STATUS_CONFIG.statuses.find(
      (s) => normalizeProjectStatus(s.value) === normalizeProjectStatus(project.status)
    )?.value || 'Planning';

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
      <div className="flex items-start gap-3">
        <Button
          type="text"
          icon={<ArrowLeft size={16} />}
          onClick={() => navigate('/projects')}
          className="rounded-xl mt-0.5"
          title="Back to Projects"
        />
        <div>
          <div className="text-xs text-muted mb-1 flex items-center gap-1.5">
            <span className="hover:text-primary cursor-pointer" onClick={() => navigate('/projects')}>
              Projects
            </span>
            <span>/</span>
            <span className="text-foreground font-semibold">{project.name}</span>
          </div>
          <Space size={8} wrap>
            <h1 className="text-xl font-black text-foreground m-0">{project.name}</h1>
            <Tag color={healthMeta.color} className="text-xs font-semibold m-0">
              {healthMeta.label}
            </Tag>
            {canChangeStatus ? (
              <Select
                size="small"
                loading={isUpdatingStatus}
                disabled={isUpdatingStatus}
                value={currentStatusOptionValue}
                onChange={onStatusChange}
                variant="borderless"
                popupMatchSelectWidth={false}
                className="min-w-[110px]"
                aria-label="Project status"
                options={PROJECT_STATUS_CONFIG.statuses}
                labelRender={() => <StatusTag status={currentStatusOptionValue} />}
              />
            ) : (
              <StatusTag status={project.status} />
            )}
            {isHidden && (
              <Tag
                color="orange"
                icon={<EyeOff size={11} />}
                className="text-xs font-semibold m-0 inline-flex items-center gap-1"
              >
                Hidden
              </Tag>
            )}
          </Space>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted mt-1">
            <span>{project.projectType || 'General'}</span>
            <span>·</span>
            <span>{project.clientName || 'Internal'}</span>
            {project.ownerName && (
              <>
                <span>·</span>
                <span className="flex items-center gap-1">
                  Lead <AssigneeAvatar name={project.ownerName} size={16} showName />
                </span>
              </>
            )}
            {(project.startDate || project.targetDate) && (
              <>
                <span>·</span>
                <span>
                  {project.startDate ? String(project.startDate).slice(0, 10) : '—'} →{' '}
                  {project.targetDate ? String(project.targetDate).slice(0, 10) : 'No end date'}
                </span>
              </>
            )}
            <span>·</span>
            <span>{isAdvancedMode ? 'Advanced mode' : 'Simple mode'}</span>
          </div>
        </div>
      </div>

      <Space wrap>
        <Button
          onClick={() => onOpenTab('documents')}
          className={`rounded-xl font-semibold text-xs shadow-xs ${overdueDocsCount ? 'border-rose-300 text-rose-600' : ''}`}
        >
          Documents{' '}
          <span className="ml-1 font-mono text-emerald-600 font-bold">
            {doneDocsCount}/{activeDocsCount}
          </span>
          {overdueDocsCount > 0 && (
            <span className="ml-1 text-rose-600">· {overdueDocsCount} overdue</span>
          )}
        </Button>

        <Button
          onClick={() => onOpenTab('settings')}
          className="rounded-xl font-semibold text-xs shadow-xs"
        >
          Members
        </Button>

        <Button
          onClick={onToggleMode}
          className={`rounded-xl font-semibold text-xs shadow-xs ${
            isAdvancedMode ? 'border-primary text-primary' : ''
          }`}
        >
          Advanced tools: {isAdvancedMode ? 'on' : 'off'}
        </Button>

        {project.status === 'planning' ? (
          <Button
            type="primary"
            icon={<Play size={14} />}
            onClick={onStartProject}
            className="rounded-xl font-bold text-xs shadow-xs"
          >
            Start project
          </Button>
        ) : canCreateTask ? (
          <Button
            type="primary"
            icon={<Plus size={14} />}
            onClick={onOpenCreateTask}
            className="rounded-xl font-bold text-xs shadow-xs"
          >
            + Task
          </Button>
        ) : null}
      </Space>
    </div>
  );
}
