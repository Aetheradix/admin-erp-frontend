import React, { useMemo, useState } from 'react';
import { Modal, Select, Avatar, Tag, Alert, Spin, Button } from 'antd';
import { Building2, EyeOff, Shield, Users } from 'lucide-react';
import type { BackendProject } from '@/store/api/projectApiSlice';
import { useGetRolesQuery } from '@/store/api/roleApiSlice';
import { useGetUsersQuery } from '@/store/api/userSlice';
import { useGetOrganizationHierarchyQuery } from '@/store/api/organizationApiSlice';

export interface HiddenFromPayload {
  departments: number[];
  users: number[];
  roles: number[];
}

interface VisibilityDraft extends HiddenFromPayload {
  sessionKey: string;
}

interface ProjectVisibilityModalProps {
  project: BackendProject | null;
  open: boolean;
  saving?: boolean;
  onCancel: () => void;
  onSave: (projectId: number, hiddenFrom: HiddenFromPayload) => Promise<void> | void;
}

export const ProjectVisibilityModal: React.FC<ProjectVisibilityModalProps> = ({
  project,
  open,
  saving = false,
  onCancel,
  onSave,
}) => {
  const { data: hierarchyData, isLoading: loadingDepts, isError: errorDepts } =
    useGetOrganizationHierarchyQuery(undefined, { skip: !open });
  const { data: users = [], isLoading: loadingUsers, isError: errorUsers } = useGetUsersQuery(
    undefined,
    { skip: !open }
  );
  const { data: rolesRes, isLoading: loadingRoles, isError: errorRoles } = useGetRolesQuery(
    undefined,
    { skip: !open }
  );

  const sessionKey = open && project
    ? `${project.project_id}:${JSON.stringify(project.hidden_from ?? {})}`
    : 'closed';
  const [draft, setDraft] = useState<VisibilityDraft | null>(null);

  const activeDraft = draft?.sessionKey === sessionKey ? draft : null;
  const hiddenDepartments = activeDraft?.departments ?? project?.hidden_from?.departments ?? [];
  const hiddenUsers = activeDraft?.users ?? project?.hidden_from?.users ?? [];
  const hiddenRoles = activeDraft?.roles ?? project?.hidden_from?.roles ?? [];

  const updateDraft = (patch: Partial<HiddenFromPayload>) => {
    setDraft({
      sessionKey,
      departments: patch.departments ?? hiddenDepartments,
      users: patch.users ?? hiddenUsers,
      roles: patch.roles ?? hiddenRoles,
    });
  };

  const setHiddenDepartments = (departments: number[]) => updateDraft({ departments });
  const setHiddenUsers = (users: number[]) => updateDraft({ users });
  const setHiddenRoles = (roles: number[]) => updateDraft({ roles });

  const departmentOptions = useMemo(
    () =>
      (hierarchyData?.data?.departments ?? []).map((dept) => ({
        value: Number(dept.id),
        label: dept.department_name,
        memberCount: dept.member_count,
      })),
    [hierarchyData]
  );

  const userOptions = useMemo(
    () =>
      users
        .filter((u) => !u.status || String(u.status).toLowerCase() === 'active')
        .map((u) => ({
          value: Number(u.id),
          label: u.name || u.username || u.email || `User #${u.id}`,
          email: u.email || '',
          designation: u.designation || u.role || '',
          department: u.department || '',
          avatar: u.image_url || u.image,
        })),
    [users]
  );

  const roleOptions = useMemo(
    () =>
      (rolesRes?.data ?? []).map((r) => ({
        value: Number(r.id),
        label: r.name,
        userCount: r.user_count,
      })),
    [rolesRes]
  );

  const totalSelected = hiddenDepartments.length + hiddenUsers.length + hiddenRoles.length;
  const hasLoadError = errorDepts || errorUsers || errorRoles;

  const handleSave = async () => {
    if (!project || saving) return;
    await onSave(project.project_id, {
      departments: hiddenDepartments,
      users: hiddenUsers,
      roles: hiddenRoles,
    });
  };

  return (
    <Modal
      open={open}
      onCancel={saving ? undefined : onCancel}
      width={560}
      centered
      destroyOnClose
      title={
        <div className="flex items-center gap-2.5 pr-6">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
            <EyeOff size={16} />
          </div>
          <div>
            <div className="text-base font-bold text-foreground leading-tight">
              Project Visibility
            </div>
            {project && (
              <div className="text-xs font-normal text-muted mt-0.5">
                {project.project_key ? `${project.project_key} · ` : ''}
                {project.project_name}
              </div>
            )}
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-between gap-2 pt-2">
          <div>
            {totalSelected > 0 && (
              <Button
                type="link"
                size="small"
                disabled={saving}
                onClick={() => {
                  setHiddenDepartments([]);
                  setHiddenUsers([]);
                  setHiddenRoles([]);
                }}
                className="px-0 text-xs"
              >
                Clear all ({totalSelected})
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={onCancel} disabled={saving}>
              Cancel
            </Button>
            <Button type="primary" loading={saving} disabled={saving} onClick={handleSave}>
              Save Visibility
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 pt-2">
        <Alert
          type="info"
          showIcon
          className="text-xs rounded-xl"
          message="Combined OR rule: this project is hidden if a user's department, user account, or role is selected below. Admins, Super Admins, and the project owner always retain access."
        />

        {hasLoadError && (
          <Alert
            type="warning"
            showIcon
            className="text-xs rounded-xl"
            message="Some organization options failed to load. Please retry or check your permissions."
          />
        )}

        {/* 1. Hide from Departments */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <Building2 size={13} className="text-primary" />
            Hide from Departments
          </label>
          <Select
            mode="multiple"
            allowClear
            showSearch
            className="w-full"
            loading={loadingDepts}
            value={hiddenDepartments}
            onChange={(vals) => setHiddenDepartments(vals.map(Number))}
            placeholder="Select departments to hide from..."
            optionFilterProp="label"
            notFoundContent={loadingDepts ? <Spin size="small" /> : 'No departments found'}
            options={departmentOptions}
            optionRender={(opt) => {
              const data = opt.data as { label: string; memberCount?: number };
              return (
                <div className="flex items-center justify-between text-xs py-0.5">
                  <span className="font-semibold text-foreground">{data.label}</span>
                  {data.memberCount != null && (
                    <span className="text-[11px] text-muted">{data.memberCount} members</span>
                  )}
                </div>
              );
            }}
          />
        </div>

        {/* 2. Hide from Users */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <Users size={13} className="text-primary" />
            Hide from Users
          </label>
          <Select
            mode="multiple"
            allowClear
            showSearch
            className="w-full"
            loading={loadingUsers}
            value={hiddenUsers}
            onChange={(vals) => setHiddenUsers(vals.map(Number))}
            placeholder="Search and select users to hide from..."
            notFoundContent={loadingUsers ? <Spin size="small" /> : 'No matching users'}
            filterOption={(input, option) => {
              const o = option as { label?: string; email?: string; designation?: string; department?: string } | undefined;
              if (!o) return false;
              const hay = `${o.label || ''} ${o.email || ''} ${o.designation || ''} ${o.department || ''}`.toLowerCase();
              return hay.includes(input.toLowerCase());
            }}
            options={userOptions}
            optionRender={(opt) => {
              const u = opt.data as {
                label: string;
                email: string;
                designation?: string;
                department?: string;
                avatar?: string;
              };
              return (
                <div className="flex items-center gap-2 py-0.5">
                  <Avatar size={22} src={u.avatar || undefined} className="shrink-0 bg-primary/15 text-primary text-[10px]">
                    {u.label.slice(0, 1).toUpperCase()}
                  </Avatar>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-foreground truncate">{u.label}</div>
                    <div className="text-[10px] text-muted truncate">
                      {[u.designation, u.department, u.email].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                </div>
              );
            }}
          />
        </div>

        {/* 3. Hide from Roles */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <Shield size={13} className="text-primary" />
            Hide from Roles
          </label>
          <Select
            mode="multiple"
            allowClear
            showSearch
            className="w-full"
            loading={loadingRoles}
            value={hiddenRoles}
            onChange={(vals) => setHiddenRoles(vals.map(Number))}
            placeholder="Select roles to hide from..."
            optionFilterProp="label"
            notFoundContent={loadingRoles ? <Spin size="small" /> : 'No roles found'}
            options={roleOptions}
            optionRender={(opt) => {
              const r = opt.data as { label: string; userCount?: number };
              return (
                <div className="flex items-center justify-between text-xs py-0.5">
                  <span className="font-semibold text-foreground">{r.label}</span>
                  {r.userCount != null && (
                    <Tag className="m-0 text-[10px]">{r.userCount} users</Tag>
                  )}
                </div>
              );
            }}
          />
        </div>
      </div>
    </Modal>
  );
};
