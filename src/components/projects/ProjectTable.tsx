import React, { useState } from 'react';
import { Table, Button, Tag, Empty, Progress, Popconfirm, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Calendar, Eye, EyeOff, Pencil, Trash2, AlertCircle } from 'lucide-react';
import { StatusTag } from './StatusTag';
import { AssigneeAvatar } from './AssigneeAvatar';
import type { BackendProject } from '@/store/api/projectApiSlice';
import { calculateProjectProgress, projectProgressColor } from '@/utils/projectProgress';
import { useHasPermission } from '@/hooks/useHasPermission';
import { useAuth } from '@/hooks/useAuth';
import { PROJECT_PERMISSION_KEYS, isTerminalProjectStatus } from '@/config/projectModule';
import { ProjectVisibilityModal, type HiddenFromPayload } from './ProjectVisibilityModal';

interface ProjectTableProps {
  projects: BackendProject[];
  loading?: boolean;
  onOpenProject: (project: BackendProject) => void;
  onEditProject?: (project: BackendProject) => void;
  onDeleteProject?: (projectId: number) => void;
  onUpdateVisibility?: (projectId: number, hiddenFrom: HiddenFromPayload) => Promise<void> | void;
  visibilitySaving?: boolean;
  className?: string;
}

const isOverdue = (p: BackendProject) => {
  const date = p.end_date || p.deadline;
  return (
    !!date &&
    new Date(date) < new Date() &&
    !isTerminalProjectStatus(p.project_status)
  );
};

export const ProjectTable: React.FC<ProjectTableProps> = ({
  projects,
  loading = false,
  onOpenProject,
  onEditProject,
  onDeleteProject,
  onUpdateVisibility,
  visibilitySaving = false,
  className = '',
}) => {
  const { user, isSuperadmin, roles } = useAuth();
  const canManageVisibilityPerm = useHasPermission(PROJECT_PERMISSION_KEYS.visibilityManage);
  const isAdminUser =
    isSuperadmin ||
    (roles || []).some((r) => ['superadmin', 'admin', 'founder'].includes(String(r).toLowerCase()));

  const [visibilityProject, setVisibilityProject] = useState<BackendProject | null>(null);

  const canManageRecordVisibility = (record: BackendProject) => {
    if (isAdminUser || canManageVisibilityPerm) return true;
    const uid = Number(user?.id || 0);
    return uid > 0 && (Number(record.owner_user_id) === uid || Number(record.created_by) === uid);
  };

  const columns: ColumnsType<BackendProject> = [
    {
      title: 'Project',
      dataIndex: 'project_name',
      key: 'project_name',
      sorter: (a, b) => (a.project_name || '').localeCompare(b.project_name || ''),
      render: (_text, record) => (
        <div
          onClick={() => onOpenProject(record)}
          className="cursor-pointer group flex flex-col gap-0.5 min-w-[160px]">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-bold text-primary px-1.5 py-0.5 rounded bg-primary/10 shrink-0">
              {record.project_key || 'PRJ'}
            </span>
            <span className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-1">
              {record.project_name || 'Untitled Project'}
            </span>
            {record.is_hidden && (
              <Tag
                color="orange"
                icon={<EyeOff size={10} />}
                className="m-0 text-[10px] font-semibold inline-flex items-center gap-1 shrink-0"
              >
                Hidden
              </Tag>
            )}
          </div>
          {record.project_description && (
            <span className="text-[11px] text-muted line-clamp-1 pl-0.5">
              {record.project_description}
            </span>
          )}
        </div>
      ),
    },
    {
      title: 'Department',
      dataIndex: 'department_name',
      key: 'department_name',
      render: (dept) =>
        dept ? (
          <Tag color="geekblue" className="text-xs m-0 rounded-md">
            {dept}
          </Tag>
        ) : (
          <span className="text-muted text-xs">—</span>
        ),
    },
    {
      title: 'Owner',
      dataIndex: 'owner_name',
      key: 'owner_name',
      render: (name) => <AssigneeAvatar name={name} size={24} showName />,
    },
    {
      title: 'Manager',
      dataIndex: 'project_manager_name',
      key: 'project_manager_name',
      render: (name) => <AssigneeAvatar name={name} size={24} showName />,
    },
    {
      title: 'Progress',
      key: 'progress',
      width: 140,
      sorter: (a, b) => {
        return calculateProjectProgress(a).percent - calculateProjectProgress(b).percent;
      },
      render: (_, record) => {
        const progress = calculateProjectProgress(record);
        return (
          <Tooltip title={`${progress.completed} of ${progress.total} ${progress.unit} done`}>
          <div className="flex items-center gap-2" aria-label={`Progress ${progress.percent} percent`}>
            <Progress
              type="circle"
              percent={progress.percent}
              size={32}
              strokeColor={projectProgressColor(progress.percent)}
              format={(p) => <span className="text-[8px] font-bold text-muted">{p}%</span>}
              aria-label={`Progress ${progress.percent} percent`}
            />
          </div>
          </Tooltip>
        );
      },
    },
    {
      title: 'Status',
      dataIndex: 'project_status',
      key: 'project_status',
      render: (status, record) => {
        const computedOverdue = isOverdue(record);
        const displayStatus = computedOverdue ? 'overdue' : status || 'planning';
        return <StatusTag status={displayStatus} />;
      },
    },
    {
      title: 'Due Date',
      key: 'due_date',
      sorter: (a, b) => {
        const da = a.end_date || a.deadline || '';
        const db = b.end_date || b.deadline || '';
        return da.localeCompare(db);
      },
      render: (_, record) => {
        const date = record.end_date || record.deadline;
        if (!date) return <span className="text-muted text-xs">—</span>;
        const overdue = isOverdue(record);
        return (
          <span
            className={`flex items-center gap-1.5 text-xs font-medium ${
              overdue ? 'text-red-500' : 'text-muted'
            }`}>
            {overdue ? (
              <AlertCircle size={12} className="text-red-500 shrink-0" />
            ) : (
              <Calendar size={12} className="text-primary shrink-0" />
            )}
            <span>{String(date).split('T')[0]}</span>
          </span>
        );
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right',
      width: 110,
      render: (_, record) => (
        <div className="flex items-center justify-end gap-1">
          <Tooltip
            title={
              canManageRecordVisibility(record)
                ? record.is_hidden
                  ? 'Hidden from selected targets · Click to edit visibility'
                  : 'Manage project visibility'
                : record.is_hidden
                  ? 'Project hidden'
                  : 'Project visible'
            }
          >
            <Button
              type="text"
              size="small"
              disabled={!canManageRecordVisibility(record) || !onUpdateVisibility}
              icon={
                record.is_hidden ? (
                  <EyeOff size={14} className="text-amber-500" />
                ) : (
                  <Eye size={14} />
                )
              }
              onClick={() => setVisibilityProject(record)}
              className="text-muted hover:text-primary hover:bg-primary/10 rounded-lg disabled:cursor-default"
            />
          </Tooltip>
          {onEditProject && (
            <Tooltip title="Edit Project">
              <Button
                type="text"
                size="small"
                icon={<Pencil size={14} />}
                onClick={() => onEditProject(record)}
                className="text-muted hover:text-blue-500 hover:bg-blue-50 rounded-lg"
              />
            </Tooltip>
          )}
          {onDeleteProject && (
            <Tooltip title="Delete Project">
              <Popconfirm
                title="Delete this project?"
                description="This action cannot be undone."
                onConfirm={() => onDeleteProject(record.project_id)}
                okText="Delete"
                cancelText="Cancel"
                okButtonProps={{ danger: true }}>
                <Button
                  type="text"
                  size="small"
                  icon={<Trash2 size={14} />}
                  className="text-muted hover:text-red-500 hover:bg-red-50 rounded-lg"
                />
              </Popconfirm>
            </Tooltip>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <Table
        columns={columns}
        dataSource={projects}
        rowKey="project_id"
        scroll={{ x: 1100 }}
        loading={loading}
        className={`rounded-2xl border border-border-subtle overflow-hidden bg-card ${className}`}
        rowClassName="hover:bg-muted/30 transition-colors"
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50'],
          showTotal: (total) => `${total} project${total !== 1 ? 's' : ''}`,
        }}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="No projects found"
              className="py-12"
            />
          ),
        }}
      />
      <ProjectVisibilityModal
        project={visibilityProject}
        open={Boolean(visibilityProject)}
        saving={visibilitySaving}
        onCancel={() => setVisibilityProject(null)}
        onSave={async (projectId, hiddenFrom) => {
          await onUpdateVisibility?.(projectId, hiddenFrom);
          setVisibilityProject(null);
        }}
      />
    </>
  );
};
