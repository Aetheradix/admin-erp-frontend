export interface ManagerInfo {
  name: string;
  role: string;
  code: string;
  reportsCount: number;
  image?: string;
}

export interface TeamMemberInfo {
  id: string;
  name: string;
  role: string;
  initials: string;
  image?: string;
}

export interface ProfileUserData {
  id?: number | string;
  name: string;
  designation: string;
  employeeId: string;
  employeeCode: string;
  email: string;
  contactNo: string;
  department: string;
  joinDate: string;
  image: string;
  workLocation: string;
  company: string;
  country: string;
  employeeType: string;
  tNumber: string;
  costCenter: string;
  subOrganization: string;
  statusText: string;
  lastSeen: string;
  workHours: string;
  autoApprove: boolean;
  address?: string;
  roles: Array<{ id: string; name: string; color?: string }>;
  manager: ManagerInfo | null;
  lineLeader: ManagerInfo | null;
  teamMembers: TeamMemberInfo[];
}

export type SensitiveFieldKey = 'accountNumber' | 'panNumber' | 'aadhaarNumber' | 'passportNumber';

import type { ProfileCompletionData } from '@/services/employeeProfileService';

export interface ProfileInfoTabProps {
  user: ProfileUserData;
  empProfile?: ProfileCompletionData | null;
  isEditing: boolean;
  onStartEdit: () => void;
  onElevationClick: () => void;
}

export interface ManageUserRolesTarget {
  id?: number | string;
  name?: string;
  username?: string;
  email?: string;
  department?: string;
  roles?: Array<{ id?: number | string; name: string }>;
  role?: string;
}

export interface ManageUserRolesModalProps {
  visible: boolean;
  onClose: () => void;
  user: ManageUserRolesTarget | null;
  onSaved?: (newRoles: Array<{ id: string | number; name: string }>) => void;
}
