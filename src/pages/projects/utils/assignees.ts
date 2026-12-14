import type { SelectableEmployee } from '../types';
import type { TeamMember } from '@/store/api/teamsApiSlice';

export function matchesEmployeeSearch(employee: SelectableEmployee, search: string): boolean {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  return `${employee.name} ${employee.email} ${employee.designation || ''} ${employee.department || ''}`
    .toLowerCase()
    .includes(query);
}

export function getEmployeeRole(employee: SelectableEmployee, fallback: string): string {
  return employee.designation || employee.roleLabel || fallback;
}

export function isEmployeeSelected(employeeId: number, selectedId: number | null): boolean {
  return Number(selectedId) === employeeId;
}

export function getTeamOwnerOptions(
  selectedIds: number[],
  members: TeamMember[],
  managerId?: number
) {
  return selectedIds.map((userId) => {
    const member = members.find((item) => Number(item.id) === Number(userId));
    const isLead = Number(managerId) === Number(userId);
    return {
      value: userId,
      label: `${member?.name || member?.username || `User #${userId}`}${isLead ? ' (Team Lead)' : ''}`,
    };
  });
}

export function getQuickEmployeeState(
  employee: SelectableEmployee,
  currentUserId: number | undefined,
  selectedId: number | null
) {
  return {
    isMe: employee.id === Number(currentUserId),
    isSelected: isEmployeeSelected(employee.id, selectedId),
  };
}

export function getTeamMemberState(
  memberId: number,
  selectedIds: number[],
  projectMemberIds: Set<number>,
  canManageMembers: boolean,
  managerId?: number
) {
  const id = Number(memberId);
  const isOnProject = projectMemberIds.has(id);
  return {
    id,
    isOnProject,
    isDisabled: !isOnProject && !canManageMembers,
    isChecked: selectedIds.includes(id),
    isLead: Number(managerId) === id,
  };
}
