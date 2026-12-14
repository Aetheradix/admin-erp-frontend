import type {
  Milestone,
  Project,
  ProjectDocument,
  ProjectTask,
  Dependency,
  Sprint,
} from '@/types/project';
import type {
  BackendDependency,
  BackendMilestone,
  BackendProject,
  BackendProjectDocument,
  BackendSprint,
  BackendTask,
} from '@/store/api/projectApiSlice';

const TASK_STATUS_MAP: Record<string, ProjectTask['status']> = {
  Completed: 'Done',
  Done: 'Done',
  'On-Going': 'In Progress',
  'In Progress': 'In Progress',
  'In-Progress': 'In Progress',
  'In Review': 'In Review',
  'In-Review': 'In Review',
  QA: 'QA',
  'In QA': 'QA',
  Blocked: 'Blocked',
  Cancelled: 'Cancelled',
  Pending: 'To Do',
  'To Do': 'To Do',
};

export function mapBackendProjectToLocal(bp: BackendProject): Project {
  return {
    id: bp.project_id,
    name: bp.project_name,
    key: bp.project_key || 'N/A',
    description: bp.project_description || '',
    clientName: bp.client_name || '',
    status: (bp.project_status as Project['status']) || 'planning',
    health: (bp.health as Project['health']) || 'on_track',
    methodology: (bp.methodology as Project['methodology']) || 'scrum',
    estimationUnit: bp.estimation_unit || 'hours',
    autoShiftMode: bp.auto_shift_mode || 'flexible',
    projectType: bp.project_type || 'General',
    mode: bp.mode || 'simple',
    leadUserId: bp.owner_user_id || bp.project_manager_id || 1,
    startDate: bp.start_date || '',
    targetDate: bp.end_date || bp.deadline || '',
    departmentId: bp.department_id,
    departmentName: bp.department_name || '',
    createdById: bp.created_by,
    createdByName: bp.created_by_name || '',
    ownerUserId: bp.owner_user_id,
    ownerName: bp.owner_name || '',
    projectManagerId: bp.project_manager_id,
    projectManagerName: bp.project_manager_name || '',
    members: [],
    createdAt: bp.created_at || '',
    updatedAt: '',
    ownershipTransferHistory: [],
  };
}

export function mapBackendMilestoneToLocal(bm: BackendMilestone): Milestone {
  return {
    id: bm.id,
    projectId: bm.project_id,
    name: bm.name,
    description: bm.description || '',
    targetDate: bm.target_date ? String(bm.target_date).slice(0, 10) : '',
    ownerUserId: bm.owner_id || 1,
    ownerName: bm.owner_name || 'Unassigned',
    isFixed: Boolean(bm.is_fixed),
    requiresSignoff: Boolean(bm.requires_signoff),
    signoffStatus: bm.approval_status || 'pending',
    status: bm.status === 'blocked' ? 'missed' : bm.status || 'not_started',
    progress: bm.progress ?? 0,
    sortOrder: bm.sort_order ?? 0,
  };
}

export function mapBackendSprintToLocal(bs: BackendSprint): Sprint {
  return {
    id: bs.id,
    projectId: bs.project_id,
    name: bs.name,
    goal: bs.goal || '',
    startDate: bs.start_date ? String(bs.start_date).slice(0, 10) : '',
    endDate: bs.end_date ? String(bs.end_date).slice(0, 10) : '',
    capacity: bs.capacity_points ?? bs.capacity_hours ?? 0,
    status: bs.status === 'planning' ? 'planned' : bs.status || 'planned',
    committedPoints: bs.total_points ?? 0,
    completedPoints: 0,
  };
}

export function mapBackendDepToLocal(bd: BackendDependency): Dependency {
  return {
    id: bd.id,
    projectId: bd.project_id,
    predecessorId: bd.predecessor_id,
    successorId: bd.successor_id,
    depType: bd.dependency_type || 'FS',
    lagDays: bd.lag_days ?? 0,
  };
}

export function mapBackendDocToLocal(bd: BackendProjectDocument): ProjectDocument {
  return {
    id: bd.id,
    projectId: bd.project_id,
    name: bd.name,
    phase: (bd.phase as ProjectDocument['phase']) || 'planning',
    ownerRole: bd.owner_role || 'Project Manager',
    ownerUserId: bd.assigned_user_id,
    ownerName: bd.assigned_user_name,
    dueDate: bd.due_date ? String(bd.due_date).slice(0, 10) : '',
    milestoneId: bd.milestone_id,
    status: bd.status || 'not_started',
    fileUrl: bd.file_url,
    fileName: bd.file_name,
    fileSizeBytes: bd.file_size,
    externalLink: bd.external_link,
    notNeededReason: bd.not_needed_reason,
    updatedAt: bd.uploaded_at,
  };
}

export function mapBackendTaskToProjectTask(
  bt: BackendTask,
  projectKey: string = 'PRJ'
): ProjectTask {
  const raw = (bt.task_status || '').trim();
  const mappedStatus: ProjectTask['status'] = !raw ? 'To Do' : TASK_STATUS_MAP[raw] ?? raw;
  const assigneeId = bt.allocated_to || 0;

  return {
    id: bt.task_id,
    projectId: bt.project_id || 0,
    keyNumber: bt.task_id,
    issueKey: bt.issue_key || `${projectKey}-${bt.task_id}`,
    title: bt.task_title,
    description: bt.task_description || '',
    type: (bt.task_type as ProjectTask['type']) || 'task',
    priority: (bt.priority as ProjectTask['priority']) || 'Medium',
    status: mappedStatus,
    labels: bt.labels || [],
    progress: bt.progress ?? 0,
    assigneeIds: bt.assignees?.length
      ? bt.assignees.map((a) => a.user_id)
      : assigneeId > 0
        ? [assigneeId]
        : [],
    assigneeNames: bt.assignees?.length
      ? bt.assignees.map((a) => a.username)
      : bt.allocated_to_name
        ? [bt.allocated_to_name]
        : [],
    assignees: bt.assignees || [],
    teamId: bt.team_id ?? null,
    teamName: bt.team_name || undefined,
    assignedTeams: bt.assigned_teams || [],
    parentTaskTitle: bt.parent_task_title || undefined,
    parentIssueKey: bt.parent_issue_key || undefined,
    parentTaskType: (bt.parent_task_type as ProjectTask['type']) || undefined,
    childCount: bt.child_count ?? 0,
    completedChildCount: bt.completed_child_count ?? 0,
    commentCount: bt.comment_count ?? 0,
    attachmentCount: bt.attachment_count ?? 0,
    durationDays: bt.duration || 1,
    estimatePoints: bt.estimate_points ?? 1,
    estimateMinutes: Math.round((bt.estimate_hours ?? 1) * 60),
    actualMinutes: Math.round((bt.actual_hours ?? 0) * 60),
    remainingMinutes: Math.round((bt.remaining_hours ?? bt.estimate_hours ?? 1) * 60),
    billable: bt.is_billable !== undefined ? Boolean(bt.is_billable) : true,
    milestoneId: bt.milestone_id ?? undefined,
    parentTaskId: bt.parent_task_id ?? undefined,
    sprintId: bt.sprint_id ?? undefined,
    remark: bt.blocked_reason || bt.remark || undefined,
    blockedReason: bt.blocked_reason || undefined,
    needs_approval: Boolean(bt.needs_approval),
    approvalStatus: bt.approval_status || 'none',
    ownerUserId: bt.owner_user_id ?? undefined,
    startDate: bt.start_date ? String(bt.start_date).slice(0, 10) : '',
    dueDate: bt.due_date ? String(bt.due_date).slice(0, 10) : '',
    assignedToId: bt.allocated_to,
    assignedToName: bt.allocated_to_name || 'Unassigned',
    assignedById: bt.allocated_by,
    assignedByName: bt.allocated_by_name,
    reportingManagerId: bt.reporting_manager_id,
    reportingManagerName: bt.reporting_manager_name,
    deptHeadId: bt.dept_head_id,
    deptHeadName: bt.dept_head_name,
    departmentId: bt.department_id,
    departmentName: bt.department_name,
  };
}
