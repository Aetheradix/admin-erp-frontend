import { useState, useEffect, useMemo, useRef } from 'react';
import { message } from 'antd';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { RefSelectProps } from 'antd/es/select';
import dayjs, { type Dayjs } from 'dayjs';
import { useAuth } from '@/hooks/useAuth';
import {
  useGetMilestonesQuery,
  useGetSprintsQuery,
  useGetProjectMembersQuery,
} from '@/store/api/projectApiSlice';
import { useGetUsersQuery } from '@/store/api/userSlice';
import { useGetTeamsQuery, useGetTeamMembersQuery } from '@/store/api/teamsApiSlice';
import type { Team, TeamMember } from '@/store/api/teamsApiSlice';
import { ISSUE_TYPE_CONFIG } from '@/components/projects/IssueTypeBadge.constants';
import { getKindLabel } from '@/components/projects/IssueTypeBadge.utils';
import { rollWeekendToMonday } from '../utils/dates';
import { getTeamOwnerOptions } from '../utils/assignees';
import { useSmartTaskSubmit } from './useSmartTaskSubmit';
import type {
  SmartTaskCreateModalProps,
  SelectableEmployee,
  AssignmentMode,
  TeamScopeMode,
} from '../types';

export function useSmartTaskCreateForm(props: SmartTaskCreateModalProps) {
  const {
    visible,
    projectId,
    projectKey = 'PRJ',
    tasks = [],
    projectMembers = [],
    advanced = true,
    canManageMembers = true,
    editTask = null,
    defaultParentTaskId,
    defaultIssueType,
    onClose,
    onSuccess,
  } = props;
  const { user } = useAuth();
  const isEditMode = Boolean(editTask);

  const { data: milestones = [] } = useGetMilestonesQuery(projectId, {
    skip: !visible || !projectId,
  });
  const { data: sprints = [] } = useGetSprintsQuery(projectId, {
    skip: !visible || !projectId || !advanced,
  });
  const { data: teams = [], isLoading: isLoadingTeams } = useGetTeamsQuery(undefined, {
    skip: !visible,
  });
  const { data: fetchedProjectMembers = [] } = useGetProjectMembersQuery(projectId, {
    skip: !visible || !projectId,
  });
  const { data: allUsers = [], isLoading: isLoadingUsers } = useGetUsersQuery(undefined, {
    skip: !visible,
  });

  // Wizard step: 0 = Task details, 1 = Who's doing it
  const [step, setStep] = useState<number>(0);

  // Step 1 fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [taskType, setTaskType] = useState<string>(defaultIssueType || 'task');
  const [milestoneId, setMilestoneId] = useState<number | null>(null);
  const [parentTaskId, setParentTaskId] = useState<number | null>(defaultParentTaskId ?? null);
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [status, setStatus] = useState<string>('To Do');
  const [startDate, setStartDate] = useState<Dayjs | null>(null);
  const [dueDate, setDueDate] = useState<Dayjs | null>(null);
  const [dateRolledNote, setDateRolledNote] = useState(false);
  const [estimateHours, setEstimateHours] = useState<number>(1);
  const [storyPoints, setStoryPoints] = useState<number>(1);
  const [sprintId, setSprintId] = useState<number | null>(null);
  const [needsApproval, setNeedsApproval] = useState<boolean>(false);
  const [isBillable, setIsBillable] = useState<boolean>(true);

  // Step 2 fields
  const [assignmentMode, setAssignmentMode] = useState<AssignmentMode>('single');
  const [singleAssigneeId, setSingleAssigneeId] = useState<number | null>(null); // null = Nobody yet
  const [employeeDropdownOpen, setEmployeeDropdownOpen] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const employeeSelectRef = useRef<RefSelectProps | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [teamScopeMode, setTeamScopeMode] = useState<TeamScopeMode>('all');
  const [selectedTeamMemberIds, setSelectedTeamMemberIds] = useState<number[]>([]);
  const [ownerUserId, setOwnerUserId] = useState<number | null>(null);

  const projectMemberIdSet = useMemo(() => {
    const set = new Set<number>(projectMembers.map((m) => Number(m.userId)));
    fetchedProjectMembers.forEach((m) => set.add(Number(m.user_id)));
    return set;
  }, [projectMembers, fetchedProjectMembers]);

  // Team members for selected team
  const { data: selectedTeamMembers = [], isLoading: isLoadingTeamMembers } =
    useGetTeamMembersQuery(selectedTeamId as number, { skip: !visible || !selectedTeamId });

  const selectedTeam: Team | undefined = useMemo(
    () => teams.find((t) => Number(t.id) === Number(selectedTeamId)),
    [teams, selectedTeamId]
  );

  // Reset controlled task fields from the latest modal input when the dialog opens.
  useEffect(() => {
    if (!visible) return;
    setStep(0);
    setDateRolledNote(false);

    if (editTask) {
      setTitle(editTask.title || '');
      setDescription(editTask.description || '');
      setTaskType(editTask.type || 'task');
      setMilestoneId(editTask.milestoneId ?? null);
      setParentTaskId(editTask.parentTaskId ?? null);
      setPriority(editTask.priority || 'Medium');
      setStatus(editTask.status || 'To Do');
      setStartDate(editTask.startDate ? dayjs(editTask.startDate) : null);
      setDueDate(editTask.dueDate ? dayjs(editTask.dueDate) : null);
      setEstimateHours(Math.max(0.5, Number(((editTask.estimateMinutes || 60) / 60).toFixed(1))));
      setStoryPoints(editTask.estimatePoints ?? 1);
      setSprintId(editTask.sprintId ?? null);
      setNeedsApproval(Boolean(editTask.needs_approval));
      setIsBillable(editTask.billable !== undefined ? Boolean(editTask.billable) : true);

      if (editTask.teamId) {
        setAssignmentMode('team');
        setSelectedTeamId(editTask.teamId);
        const ids = (editTask.assigneeIds || []).filter((id) => id > 0);
        setSelectedTeamMemberIds(ids);
        setOwnerUserId(editTask.ownerUserId || editTask.assignedToId || ids[0] || null);
        setTeamScopeMode('some');
      } else {
        setAssignmentMode('single');
        const aid = editTask.assignedToId || editTask.assigneeIds?.[0] || null;
        setSingleAssigneeId(aid && aid > 0 ? aid : null);
        setSelectedTeamId(null);
        setSelectedTeamMemberIds([]);
        setOwnerUserId(aid && aid > 0 ? aid : null);
      }
    } else {
      setTitle('');
      setDescription('');
      setTaskType(defaultIssueType || 'task');
      setMilestoneId(null);
      setParentTaskId(defaultParentTaskId ?? null);
      setPriority('Medium');
      setStatus('To Do');
      setStartDate(null);
      setDueDate(null);
      setEstimateHours(1);
      setStoryPoints(1);
      setSprintId(null);
      setNeedsApproval(false);
      setIsBillable(true);
      setAssignmentMode('single');
      setSingleAssigneeId(null);
      setEmployeeDropdownOpen(false);
      setEmployeeSearch('');
      setSelectedTeamId(null);
      setTeamScopeMode('all');
      setSelectedTeamMemberIds([]);
      setOwnerUserId(null);
    }
  }, [visible, editTask, defaultIssueType, defaultParentTaskId]);

  // Inherit milestone from parent task when parent changes in create mode.
  useEffect(() => {
    if (!parentTaskId || isEditMode) return;
    const parent = tasks.find((t) => Number(t.id) === Number(parentTaskId));
    if (parent?.milestoneId) {
      setMilestoneId(parent.milestoneId);
    }
  }, [parentTaskId, tasks, isEditMode]);

  // Synchronize the selected members after the team query resolves.
  useEffect(() => {
    if (!selectedTeamId || isLoadingTeamMembers || selectedTeamMembers.length === 0) return;
    if (isEditMode && selectedTeamMemberIds.length > 0) return;

    const eligible = canManageMembers
      ? selectedTeamMembers
      : selectedTeamMembers.filter((m) => projectMemberIdSet.has(Number(m.id)));
    const ids = eligible.map((m) => Number(m.id));
    setSelectedTeamMemberIds(ids);
    setTeamScopeMode('all');

    // Default accountable owner: team lead if ticked, else first person
    const leadId = selectedTeam?.manager_id ? Number(selectedTeam.manager_id) : null;
    if (leadId && ids.includes(leadId)) {
      setOwnerUserId(leadId);
    } else {
      setOwnerUserId(ids[0] ?? null);
    }
    // selectedTeamMemberIds is checked to avoid overwriting edit selections; changing its length
    // alone should not trigger this initialization effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedTeamId,
    isLoadingTeamMembers,
    selectedTeamMembers,
    canManageMembers,
    projectMemberIdSet,
    selectedTeam?.manager_id,
    isEditMode,
  ]);

  // Unified searchable employee list: current user first, then project members, then company staff
  const selectableEmployees: SelectableEmployee[] = useMemo(() => {
    const map = new Map<number, SelectableEmployee>();

    // 1. Project members from props
    projectMembers.forEach((m) => {
      const uid = Number(m.userId);
      if (!uid) return;
      map.set(uid, {
        id: uid,
        name: m.name || m.email || `User #${uid}`,
        email: m.email || '',
        avatar: m.avatar,
        roleLabel: m.role ? m.role.charAt(0).toUpperCase() + m.role.slice(1) : 'Member',
        isProjectMember: true,
      });
    });

    // 2. Live project members from backend query
    fetchedProjectMembers.forEach((m) => {
      const uid = Number(m.user_id);
      if (!uid) return;
      const prev = map.get(uid);
      map.set(uid, {
        id: uid,
        name: m.name || prev?.name || m.email || `User #${uid}`,
        email: m.email || prev?.email || '',
        avatar: m.image_url || prev?.avatar,
        designation: m.designation || prev?.designation,
        department: m.department || prev?.department,
        roleLabel: m.role
          ? m.role.charAt(0).toUpperCase() + m.role.slice(1)
          : prev?.roleLabel || 'Member',
        isProjectMember: true,
      });
    });

    // 3. All company staff from /users (enrich existing + add others if lead/admin or fallback)
    allUsers.forEach((u) => {
      const uid = Number(u.id);
      if (!uid) return;
      const existing = map.get(uid);
      const isMember = projectMemberIdSet.has(uid);
      if (!existing && !canManageMembers && projectMemberIdSet.size > 0) {
        return;
      }
      map.set(uid, {
        id: uid,
        name: existing?.name || u.name || u.username || u.email || `User #${uid}`,
        email: existing?.email || u.email || '',
        avatar: existing?.avatar || u.image_url || u.image,
        designation: existing?.designation || u.designation || u.role,
        department: existing?.department || u.department,
        roleLabel: existing?.roleLabel || (isMember ? 'Member' : 'Employee'),
        isProjectMember: isMember,
      });
    });

    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (a.id === Number(user?.id)) return -1;
      if (b.id === Number(user?.id)) return 1;
      if (a.isProjectMember !== b.isProjectMember) return a.isProjectMember ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [
    projectMembers,
    fetchedProjectMembers,
    allUsers,
    projectMemberIdSet,
    canManageMembers,
    user?.id,
  ]);

  const selectedSingleEmployee = useMemo(
    () =>
      singleAssigneeId != null
        ? selectableEmployees.find((e) => e.id === Number(singleAssigneeId)) || {
            id: Number(singleAssigneeId),
            name:
              editTask?.assignedToId === Number(singleAssigneeId) && editTask?.assignedToName
                ? editTask.assignedToName
                : Number(singleAssigneeId) === Number(user?.id)
                  ? user?.username || 'Me'
                  : `User #${singleAssigneeId}`,
            email: '',
            isProjectMember: true,
          }
        : null,
    [singleAssigneeId, selectableEmployees, editTask, user]
  );

  // Valid parents for the selected task type (A5)
  const validParentTasks = useMemo(() => {
    const cfg = ISSUE_TYPE_CONFIG[taskType] || ISSUE_TYPE_CONFIG.task;
    const allowedParents = cfg.allowedParents || [];
    if (allowedParents.length === 0) return [];
    return tasks.filter(
      (t) => (!editTask || Number(t.id) !== Number(editTask.id)) && allowedParents.includes(t.type)
    );
  }, [tasks, taskType, editTask]);

  const typeOptions = useMemo(() => {
    if (!advanced) {
      return [
        { value: 'task', label: getKindLabel('task', false) },
        { value: 'bug', label: getKindLabel('bug', false) },
      ];
    }
    return [
      { value: 'task', label: 'Task' },
      { value: 'bug', label: 'Bug' },
      { value: 'story', label: 'Story' },
      { value: 'epic', label: 'Epic' },
      { value: 'subtask', label: 'Subtask' },
    ];
  }, [advanced]);

  const milestoneOptions = useMemo(
    () => milestones.map((item) => ({ value: item.id, label: item.name })),
    [milestones]
  );
  const parentTaskOptions = useMemo(
    () =>
      validParentTasks.map((task) => ({
        value: task.id,
        label: `${task.issueKey || `#${task.id}`} · ${task.title} (${getKindLabel(task.type, advanced)})`,
      })),
    [advanced, validParentTasks]
  );
  const sprintOptions = useMemo(
    () => sprints.map((sprint) => ({ value: sprint.id, label: sprint.name })),
    [sprints]
  );
  const statusOptions = useMemo(
    () =>
      isEditMode
        ? [
            { value: 'To Do', label: 'To Do' },
            { value: 'In Progress', label: 'In Progress' },
            { value: 'In Review', label: 'In Review (auto via approval)', disabled: true },
            { value: 'Blocked', label: 'Blocked' },
            { value: 'Done', label: 'Done' },
          ]
        : [
            { value: 'To Do', label: 'To Do' },
            { value: 'In Progress', label: 'In Progress' },
          ],
    [isEditMode]
  );
  const priorityOptions = [
    { value: 'High', label: 'High' },
    { value: 'Medium', label: 'Medium' },
    { value: 'Low', label: 'Low' },
  ];

  const handleTaskTypeChange = (value: string) => {
    setTaskType(value);
    setParentTaskId(null);
  };
  const handleAssignmentModeChange = (value: AssignmentMode) => setAssignmentMode(value);
  const handleParentTaskChange = (value: number | null) => setParentTaskId(value ?? null);
  const handleTitleChange = (value: string) => setTitle(value);
  const handleDescriptionChange = (value: string) => setDescription(value);
  const handleMilestoneChange = (value: number | null) => setMilestoneId(value ?? null);
  const handlePriorityChange = (value: 'High' | 'Medium' | 'Low') => setPriority(value);
  const handleStatusChange = (value: string) => setStatus(value);
  const handleEstimateHoursChange = (value: number | null) => setEstimateHours(Number(value ?? 0));
  const handleStoryPointsChange = (value: number | null) => setStoryPoints(Number(value ?? 0));
  const handleSprintChange = (value: number | null) => setSprintId(value ?? null);
  const handleNeedsApprovalChange = (checked: boolean) => setNeedsApproval(checked);
  const handleBillableChange = (checked: boolean) => setIsBillable(checked);

  const handleDueDateChange = (val: Dayjs | null) => {
    const { date, rolled } = rollWeekendToMonday(val);
    setDueDate(date);
    if (!advanced) {
      setStartDate(date);
    }
    setDateRolledNote(rolled);
  };

  const handleStartDateChange = (val: Dayjs | null) => {
    const { date, rolled } = rollWeekendToMonday(val);
    setStartDate(date);
    setDateRolledNote(rolled);
  };

  const goToStep2 = () => {
    if (!title.trim()) {
      message.warning('Give the task a title first.');
      return;
    }
    setStep(1);
  };

  const handleToggleTeamMember = (member: TeamMember) => {
    const uid = Number(member.id);
    const isOnProject = projectMemberIdSet.has(uid);
    if (!isOnProject && !canManageMembers) return;

    setSelectedTeamMemberIds((prev) => {
      const exists = prev.includes(uid);
      const next = exists ? prev.filter((id) => id !== uid) : [...prev, uid];
      const eligibleCount = canManageMembers
        ? selectedTeamMembers.length
        : selectedTeamMembers.filter((m) => projectMemberIdSet.has(Number(m.id))).length;
      setTeamScopeMode(next.length === eligibleCount && eligibleCount > 0 ? 'all' : 'some');

      if (!next.includes(Number(ownerUserId))) {
        const leadId = selectedTeam?.manager_id ? Number(selectedTeam.manager_id) : null;
        setOwnerUserId(leadId && next.includes(leadId) ? leadId : (next[0] ?? null));
      } else if (!ownerUserId && next.length > 0) {
        setOwnerUserId(next[0]);
      }
      return next;
    });
  };

  const handleScopeToggle = (mode: TeamScopeMode) => {
    setTeamScopeMode(mode);
    if (mode === 'all') {
      const eligible = canManageMembers
        ? selectedTeamMembers
        : selectedTeamMembers.filter((m) => projectMemberIdSet.has(Number(m.id)));
      const ids = eligible.map((m) => Number(m.id));
      setSelectedTeamMemberIds(ids);
      const leadId = selectedTeam?.manager_id ? Number(selectedTeam.manager_id) : null;
      setOwnerUserId(leadId && ids.includes(leadId) ? leadId : (ids[0] ?? null));
    }
  };

  const openEmployeePicker = () => {
    setEmployeeDropdownOpen(true);
    window.setTimeout(() => employeeSelectRef.current?.focus(), 0);
  };

  const handleEmployeeTriggerKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    openEmployeePicker();
  };

  const removeSingleAssignee = () => {
    setSingleAssigneeId(null);
    setEmployeeDropdownOpen(false);
  };

  const selectSingleAssignee = (value: number | string | undefined) => {
    setSingleAssigneeId(value != null ? Number(value) : null);
    setEmployeeSearch('');
    setEmployeeDropdownOpen(false);
  };

  const clearSingleAssignee = () => {
    setSingleAssigneeId(null);
    setEmployeeSearch('');
  };

  const toggleQuickAssignee = (employeeId: number) => {
    setSingleAssigneeId((current) => (Number(current) === employeeId ? null : employeeId));
    setEmployeeDropdownOpen(false);
  };

  const selectTeam = (teamId: number) => setSelectedTeamId(teamId);
  const setAccountableOwner = (userId: number) => setOwnerUserId(userId);
  const setEmployeeDropdownVisibility = (open: boolean) => setEmployeeDropdownOpen(open);
  const searchEmployees = (query: string) => setEmployeeSearch(query);
  const teamOwnerOptions = getTeamOwnerOptions(
    selectedTeamMemberIds,
    selectedTeamMembers,
    selectedTeam?.manager_id
  );

  // Resolved assignee list (owner stored first per spec)
  const resolvedAssignees = useMemo(() => {
    if (assignmentMode === 'single') {
      return singleAssigneeId ? [singleAssigneeId] : [];
    }
    if (!selectedTeamId || selectedTeamMemberIds.length === 0) return [];
    const unique = [...new Set(selectedTeamMemberIds)];
    if (ownerUserId && unique.includes(ownerUserId)) {
      return [ownerUserId, ...unique.filter((id) => id !== ownerUserId)];
    }
    return unique;
  }, [assignmentMode, singleAssigneeId, selectedTeamId, selectedTeamMemberIds, ownerUserId]);

  const hasAnyAssignee = resolvedAssignees.length > 0;

  // Spec summary line
  const summaryLine = useMemo(() => {
    if (assignmentMode === 'single') {
      if (!selectedSingleEmployee) {
        return 'Nobody yet. The task goes on the board unassigned.';
      }
      return `${selectedSingleEmployee.name} will do this task`;
    }

    if (!selectedTeam) {
      return 'Pick a team to assign this task.';
    }
    if (selectedTeamMemberIds.length === 0) {
      return `${selectedTeam.name}: no members selected yet.`;
    }

    const totalCount = selectedTeamMembers.length || selectedTeamMemberIds.length;
    const isAll = selectedTeamMemberIds.length === totalCount;
    const orderedIds = resolvedAssignees;
    const names = orderedIds.map((uid) => {
      const tm = selectedTeamMembers.find((m) => Number(m.id) === Number(uid));
      const pm = selectableEmployees.find((p) => p.id === Number(uid));
      const base = tm?.name || tm?.username || pm?.name || `User #${uid}`;
      return orderedIds.length >= 2 && Number(uid) === Number(ownerUserId) ? `${base} ★` : base;
    });

    const prefix = isAll
      ? `${selectedTeam.name}: all`
      : `${selectedTeam.name}: ${selectedTeamMemberIds.length} of ${totalCount}`;
    return `${prefix} (${names.join(', ')})`;
  }, [
    assignmentMode,
    selectedSingleEmployee,
    selectableEmployees,
    selectedTeam,
    selectedTeamMembers,
    selectedTeamMemberIds,
    resolvedAssignees,
    ownerUserId,
  ]);

  const { submitTask: handleSubmit, isSubmitting } = useSmartTaskSubmit({
    projectId,
    title,
    description,
    taskType,
    milestoneId,
    parentTaskId,
    priority,
    status,
    startDate,
    dueDate,
    estimateHours,
    storyPoints,
    sprintId,
    isBillable,
    needsApproval,
    resolvedAssignees,
    ownerUserId,
    assignmentMode,
    selectedTeamId,
    advanced,
    editTask: isEditMode ? editTask : null,
    onSuccess,
    onMissingTitle: () => setStep(0),
  });

  const hasChildren = Boolean(editTask && (editTask.childCount ?? 0) > 0);

  return {
    visible,
    projectId,
    projectKey,
    tasks,
    projectMembers,
    advanced,
    canManageMembers,
    editTask,
    defaultParentTaskId,
    defaultIssueType,
    onClose,
    onSuccess,
    user,
    isEditMode,
    milestones,
    sprints,
    teams,
    isLoadingTeams,
    fetchedProjectMembers,
    allUsers,
    isLoadingUsers,
    step,
    setStep,
    title,
    setTitle,
    description,
    setDescription,
    taskType,
    setTaskType,
    milestoneId,
    setMilestoneId,
    parentTaskId,
    setParentTaskId,
    priority,
    setPriority,
    status,
    setStatus,
    startDate,
    setStartDate,
    dueDate,
    setDueDate,
    dateRolledNote,
    setDateRolledNote,
    estimateHours,
    setEstimateHours,
    storyPoints,
    setStoryPoints,
    sprintId,
    setSprintId,
    needsApproval,
    setNeedsApproval,
    isBillable,
    setIsBillable,
    assignmentMode,
    setAssignmentMode,
    singleAssigneeId,
    setSingleAssigneeId,
    employeeDropdownOpen,
    setEmployeeDropdownOpen,
    employeeSearch,
    setEmployeeSearch,
    employeeSelectRef,
    selectedTeamId,
    setSelectedTeamId,
    teamScopeMode,
    setTeamScopeMode,
    selectedTeamMemberIds,
    setSelectedTeamMemberIds,
    ownerUserId,
    setOwnerUserId,
    projectMemberIdSet,
    selectedTeamMembers,
    isLoadingTeamMembers,
    selectedTeam,
    selectableEmployees,
    selectedSingleEmployee,
    validParentTasks,
    typeOptions,
    milestoneOptions,
    parentTaskOptions,
    sprintOptions,
    statusOptions,
    priorityOptions,
    handleTaskTypeChange,
    handleAssignmentModeChange,
    handleParentTaskChange,
    handleTitleChange,
    handleDescriptionChange,
    handleMilestoneChange,
    handlePriorityChange,
    handleStatusChange,
    handleEstimateHoursChange,
    handleStoryPointsChange,
    handleSprintChange,
    handleNeedsApprovalChange,
    handleBillableChange,
    handleDueDateChange,
    handleStartDateChange,
    goToStep2,
    handleToggleTeamMember,
    handleScopeToggle,
    openEmployeePicker,
    handleEmployeeTriggerKeyDown,
    removeSingleAssignee,
    selectSingleAssignee,
    clearSingleAssignee,
    toggleQuickAssignee,
    selectTeam,
    setAccountableOwner,
    setEmployeeDropdownVisibility,
    searchEmployees,
    teamOwnerOptions,
    resolvedAssignees,
    hasAnyAssignee,
    summaryLine,
    handleSubmit,
    isSubmitting,
    hasChildren,
  };
}

export type SmartTaskCreateFormModel = ReturnType<typeof useSmartTaskCreateForm>;
