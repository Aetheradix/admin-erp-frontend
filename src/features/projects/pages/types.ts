import type { ProjectPhase } from '@/types/phase';
import type { ProjectMember, ProjectTask } from '@/types/project';
import type { Dayjs } from 'dayjs';

export interface ProjectFormValues {
  project_name: string;
  project_key?: string;
  description?: string;
  department_id?: number;
  owner_user_id?: number;
  project_manager_id?: number;
  start_date?: Dayjs | null;
  end_date?: Dayjs | null;
  methodology?: string;
  priority?: string;
  project_status?: string;
  project_type?: string;
  mode?: 'simple' | 'advanced';
  client_name?: string;
  estimation_unit?: 'hours' | 'points';
  auto_shift_mode?: 'strict' | 'flexible' | 'off';
  member_ids?: number[];
}

export interface SmartTaskCreateModalProps {
  visible: boolean;
  projectId: number;
  projectKey?: string;
  phases?: ProjectPhase[];
  tasks?: ProjectTask[];
  projectMembers?: ProjectMember[];
  advanced?: boolean;
  canManageMembers?: boolean;
  editTask?: ProjectTask | null;
  defaultParentTaskId?: number;
  defaultIssueType?: string;
  onClose: () => void;
  onSuccess: (task?: unknown, started?: boolean) => void;
}

export type AssignmentMode = 'single' | 'team';
export type TeamScopeMode = 'all' | 'some';

export interface SelectableEmployee {
  id: number;
  name: string;
  email: string;
  avatar?: string;
  designation?: string;
  department?: string;
  roleLabel?: string;
  isProjectMember: boolean;
}
