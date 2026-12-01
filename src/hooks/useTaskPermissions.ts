import { useMemo } from 'react';
import { useAuth } from './useAuth';
import type { Project, ProjectTask } from '@/types/project';

const ADMIN_ROLES = new Set(['superadmin', 'admin', 'founder', 'hr', 'hradmin', 'manager']);

export function useTaskPermissions(project?: Project | null) {
  const { user } = useAuth();

  return useMemo(() => {
    const userId = user?.id ?? 0;
    const roleNames: string[] = [];
    if (user?.role) roleNames.push(String(user.role).toLowerCase());
    if (Array.isArray(user?.roles)) {
      user.roles.forEach((r) => {
        const name = typeof r === 'string' ? r : r?.name;
        if (name) roleNames.push(String(name).toLowerCase());
      });
    }

    const isOrgAdmin = roleNames.some((r) => ADMIN_ROLES.has(r));
    const memberRole = project?.members?.find((m) => Number(m.userId) === Number(userId))?.role;
    const isProjectOwnerOrLead =
      Boolean(project) &&
      (Number(project?.leadUserId) === Number(userId) ||
        Number(project?.ownerUserId) === Number(userId) ||
        Number(project?.projectManagerId) === Number(userId));

    const isLead = isOrgAdmin || isProjectOwnerOrLead || memberRole === 'lead' || memberRole === 'manager';
    const isViewer = !isLead && memberRole === 'viewer';
    const canCreate = isLead || memberRole === 'member' || !memberRole;

    const isAssignee = (task: ProjectTask) => {
      if (!userId) return false;
      if (Number(task.assignedToId) === Number(userId)) return true;
      if (Array.isArray(task.assigneeIds) && task.assigneeIds.some((id) => Number(id) === Number(userId))) {
        return true;
      }
      if (Array.isArray(task.assignees) && task.assignees.some((a) => Number(a.user_id) === Number(userId))) {
        return true;
      }
      return false;
    };

    return {
      isOrgAdmin,
      isLead,
      isViewer,
      canCreate: !isViewer && canCreate,
      canEdit: (task: ProjectTask) => !isViewer && (isLead || isAssignee(task)),
      canChangeStatus: (task: ProjectTask) => !isViewer && (isLead || isAssignee(task)),
      canManageMembers: isLead,
    };
  }, [project, user]);
}
