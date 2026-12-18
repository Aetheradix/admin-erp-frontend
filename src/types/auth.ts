import type { UserRole } from '@/config/navItems';

export interface TeamScope {
  roleId: number;
  roleName: string;
  teamId: number | null;
  teamName?: string | null;
}

export interface UserRbac {
  userId: number;
  username: string;
  email: string;
  department?: string;
  roles: string[];
  isSuperadmin: boolean;
  permissions: string[];
  teamScopes: TeamScope[];
}

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  image_url?: string;
  designation?: string;
  employeeId?: string;
  employee_id?: string;
  employee_code?: string;
  employeeCode?: string;
  contact_number?: string;
  department?: string;
  join_date?: string;
  roles?: Array<string | { id?: number | string; name: string; is_system?: boolean }>;
  permissions?: string[];
  work_location?: string;
  workLocation?: string;
  address?: string;
  company?: string;
  country?: string;
  employee_type?: string;
  employeeType?: string;
  sub_organization?: string;
  subOrganization?: string;
  status_text?: string;
  last_seen?: string;
  work_hours?: string;
  /** Onboarding fields – present for invited users */
  is_temporary_password?: boolean;
  is_onboarded?: boolean;
  onboarding_step?: number;
}

export interface LoginCredentials {
  username?: string;
  email?: string;
  password?: string;
}

export interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  permissions: string[];
  roles: string[];
  teamScopes: TeamScope[];
  isSuperadmin: boolean;
  hasPermission: (permission: string) => boolean;
  refreshPermissions: () => Promise<void>;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
  /** Update user state + localStorage after onboarding steps */
  updateUser: (partial: Partial<User>, newToken?: string) => void;
}
