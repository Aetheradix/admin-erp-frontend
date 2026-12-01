import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  Steps,
  Input,
  Select,
  DatePicker,
  Button,
  Tag,
  Avatar,
  Checkbox,
  Segmented,
  InputNumber,
  Empty,
  Spin,
  Tooltip,
  message,
} from 'antd';
import {
  Users,
  User,
  ArrowLeft,
  ArrowRight,
  Crown,
  Check,
  Play,
  ShieldCheck,
  UserPlus,
  Lock,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import dayjs, { type Dayjs } from 'dayjs';
import { useAuth } from '@/hooks/useAuth';
import {
  useCreateTaskRealMutation,
  useUpdateTaskRealMutation,
  useGetMilestonesQuery,
  useGetSprintsQuery,
} from '@/store/api/projectApiSlice';
import { useGetTeamsQuery, useGetTeamMembersQuery } from '@/store/api/teamsApiSlice';
import type { Team, TeamMember } from '@/store/api/teamsApiSlice';
import {
  ISSUE_TYPE_CONFIG,
  IssueTypeBadge,
  getKindLabel,
} from '@/components/projects/IssueTypeBadge';
import type { ProjectPhase } from '@/types/phase';
import type { ProjectMember, ProjectTask } from '@/types/project';

const { TextArea } = Input;

interface SmartTaskCreateModalProps {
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

type AssignmentMode = 'single' | 'team';
type TeamScopeMode = 'all' | 'some';

/** Roll Saturday/Sunday forward to Monday per spec A3 */
function rollWeekendToMonday(d: Dayjs | null): { date: Dayjs | null; rolled: boolean } {
  if (!d) return { date: null, rolled: false };
  const day = d.day();
  if (day === 6) return { date: d.add(2, 'day'), rolled: true };
  if (day === 0) return { date: d.add(1, 'day'), rolled: true };
  return { date: d, rolled: false };
}

export const SmartTaskCreateModal: React.FC<SmartTaskCreateModalProps> = ({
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
}) => {
  const { user } = useAuth();
  const isEditMode = Boolean(editTask);

  const [createTaskReal, { isLoading: isCreating }] = useCreateTaskRealMutation();
  const [updateTaskReal, { isLoading: isUpdating }] = useUpdateTaskRealMutation();
  const isSubmitting = isCreating || isUpdating;

  const { data: milestones = [] } = useGetMilestonesQuery(projectId, {
    skip: !visible || !projectId,
  });
  const { data: sprints = [] } = useGetSprintsQuery(projectId, {
    skip: !visible || !projectId || !advanced,
  });
  const { data: teams = [], isLoading: isLoadingTeams } = useGetTeamsQuery(undefined, {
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
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [teamScopeMode, setTeamScopeMode] = useState<TeamScopeMode>('all');
  const [selectedTeamMemberIds, setSelectedTeamMemberIds] = useState<number[]>([]);
  const [ownerUserId, setOwnerUserId] = useState<number | null>(null);

  const projectMemberIdSet = useMemo(
    () => new Set(projectMembers.map((m) => Number(m.userId))),
    [projectMembers]
  );

  // Team members for selected team
  const { data: selectedTeamMembers = [], isLoading: isLoadingTeamMembers } = useGetTeamMembersQuery(
    selectedTeamId as number,
    { skip: !visible || !selectedTeamId }
  );

  const selectedTeam: Team | undefined = useMemo(
    () => teams.find((t) => Number(t.id) === Number(selectedTeamId)),
    [teams, selectedTeamId]
  );

  // Initialize / reset form when modal opens or editTask changes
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
      setSingleAssigneeId(user?.id ?? null);
      setSelectedTeamId(null);
      setTeamScopeMode('all');
      setSelectedTeamMemberIds([]);
      setOwnerUserId(user?.id ?? null);
    }
  }, [visible, editTask, defaultIssueType, defaultParentTaskId, user?.id]);

  // Inherit milestone from parent task when parent changes in create mode
  useEffect(() => {
    if (!parentTaskId || isEditMode) return;
    const parent = tasks.find((t) => Number(t.id) === Number(parentTaskId));
    if (parent?.milestoneId) {
      setMilestoneId(parent.milestoneId);
    }
  }, [parentTaskId, tasks, isEditMode]);

  // When a team is picked and its members finish loading, tick eligible members if in 'all' mode (and not editing)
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
  }, [
    selectedTeamId,
    isLoadingTeamMembers,
    selectedTeamMembers,
    canManageMembers,
    projectMemberIdSet,
    selectedTeam?.manager_id,
    isEditMode,
  ]);

  // Sorted project members with current user first marked (me)
  const sortedProjectMembers = useMemo(() => {
    const list = [...projectMembers];
    list.sort((a, b) => {
      if (Number(a.userId) === Number(user?.id)) return -1;
      if (Number(b.userId) === Number(user?.id)) return 1;
      return (a.name || '').localeCompare(b.name || '');
    });
    return list;
  }, [projectMembers, user?.id]);

  // Valid parents for the selected task type (A5)
  const validParentTasks = useMemo(() => {
    const cfg = ISSUE_TYPE_CONFIG[taskType] || ISSUE_TYPE_CONFIG.task;
    const allowedParents = cfg.allowedParents || [];
    if (allowedParents.length === 0) return [];
    return tasks.filter(
      (t) =>
        (!editTask || Number(t.id) !== Number(editTask.id)) &&
        allowedParents.includes(t.type)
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
      if (!singleAssigneeId) {
        return 'Nobody yet. The task goes on the board unassigned.';
      }
      const m = projectMembers.find((p) => Number(p.userId) === Number(singleAssigneeId));
      const name = m?.name || (Number(singleAssigneeId) === Number(user?.id) ? user?.username : 'Selected member');
      return `${name} will do this task`;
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
      const pm = projectMembers.find((m) => Number(m.userId) === Number(uid));
      const base = tm?.name || tm?.username || pm?.name || `User #${uid}`;
      return orderedIds.length >= 2 && Number(uid) === Number(ownerUserId) ? `${base} ★` : base;
    });

    const prefix = isAll
      ? `${selectedTeam.name}: all`
      : `${selectedTeam.name}: ${selectedTeamMemberIds.length} of ${totalCount}`;
    return `${prefix} (${names.join(', ')})`;
  }, [
    assignmentMode,
    singleAssigneeId,
    projectMembers,
    user?.id,
    user?.username,
    selectedTeam,
    selectedTeamMembers,
    selectedTeamMemberIds,
    resolvedAssignees,
    ownerUserId,
  ]);

  const handleSubmit = async (startImmediately = false) => {
    if (!title.trim()) {
      message.warning('Give the task a title first.');
      setStep(0);
      return;
    }

    const effectiveStatus = startImmediately ? 'In Progress' : status;
    const primaryId = resolvedAssignees[0] ?? null;
    const effectiveOwner = resolvedAssignees.length >= 2 ? (ownerUserId ?? primaryId) : primaryId;

    const payload: Record<string, unknown> = {
      project_id: projectId,
      task_title: title.trim(),
      task_description: description.trim() || undefined,
      task_type: taskType,
      milestone_id: milestoneId || null,
      parent_task_id: parentTaskId || null,
      priority,
      task_status: effectiveStatus,
      start_date: advanced
        ? (startDate ? startDate.format('YYYY-MM-DD') : null)
        : (dueDate ? dueDate.format('YYYY-MM-DD') : null),
      due_date: dueDate ? dueDate.format('YYYY-MM-DD') : null,
      estimate_hours: advanced ? estimateHours : 1,
      estimate_points: advanced ? storyPoints : 1,
      sprint_id: advanced ? sprintId || null : null,
      is_billable: advanced ? (isBillable ? 1 : 0) : 1,
      needs_approval: needsApproval ? 1 : 0,
      allocated_to: primaryId,
      owner_user_id: effectiveOwner,
      assignee_ids: resolvedAssignees,
      team_id: assignmentMode === 'team' ? selectedTeamId : null,
      team_ids: assignmentMode === 'team' && selectedTeamId ? [selectedTeamId] : [],
    };

    try {
      let result;
      if (isEditMode && editTask) {
        // Parent is not editable after creation per spec
        delete payload.parent_task_id;
        result = await updateTaskReal({ id: editTask.id, data: payload }).unwrap();
        message.success('Task updated');
      } else {
        result = await createTaskReal(payload).unwrap();
        message.success(startImmediately ? 'Task created and started!' : 'Task created!');
      }
      onSuccess(result, startImmediately);
    } catch (err: unknown) {
      const apiMsg =
        (err as { data?: { message?: string }; message?: string })?.data?.message ||
        (err as { message?: string })?.message ||
        'Could not save task';
      message.error(apiMsg);
    }
  };

  const hasChildren = Boolean(editTask && (editTask.childCount ?? 0) > 0);

  return (
    <Modal
      open={visible}
      onCancel={onClose}
      footer={null}
      width={720}
      centered
      destroyOnClose
      title={
        <div className="flex items-center justify-between pr-6">
          <div>
            <div className="text-base font-bold text-main">
              {isEditMode ? `Edit ${editTask?.issueKey || 'task'}` : `New task in ${projectKey}`}
            </div>
            <div className="text-xs text-muted font-normal mt-0.5">
              {advanced ? 'Advanced tools on' : 'Simple mode'} · Nothing is saved until the final step
            </div>
          </div>
          <IssueTypeBadge type={taskType} advanced={advanced} />
        </div>
      }
    >
      {/* Clickable 2-Step Indicator (Spec A3) */}
      <div className="mb-5 pt-2">
        <Steps
          current={step}
          size="small"
          onChange={(nextStep) => {
            if (nextStep === 1) {
              goToStep2();
            } else {
              setStep(0);
            }
          }}
          items={[
            { title: <span className="cursor-pointer font-semibold">1 Task details</span> },
            { title: <span className="cursor-pointer font-semibold">2 Who&apos;s doing it</span> },
          ]}
        />
      </div>

      <div className="max-h-[65vh] overflow-y-auto pr-1">
        <AnimatePresence mode="wait">
          {step === 0 ? (
            <motion.div
              key="step-details"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.16 }}
              className="space-y-4"
            >
              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-main mb-1">
                  Title <span className="text-rose-500">*</span>
                </label>
                <Input
                  autoFocus
                  size="large"
                  placeholder="What needs doing?"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onPressEnter={goToStep2}
                />
              </div>

              {/* Type + Step/Milestone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-main mb-1">
                    Type
                    {hasChildren && (
                      <span className="ml-1.5 text-[11px] font-normal text-muted">
                        (locked — has children)
                      </span>
                    )}
                  </label>
                  <Select
                    className="w-full"
                    value={taskType}
                    disabled={hasChildren}
                    onChange={(val) => {
                      setTaskType(val);
                      setParentTaskId(null);
                    }}
                    options={typeOptions}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-main mb-1">
                    {advanced ? 'Milestone' : 'Step'}
                  </label>
                  <Select
                    className="w-full"
                    allowClear
                    placeholder={advanced ? 'No milestone' : 'No step'}
                    value={milestoneId}
                    onChange={(val) => setMilestoneId(val ?? null)}
                    options={milestones.map((m) => ({
                      value: m.id,
                      label: m.name,
                    }))}
                  />
                </div>
              </div>

              {/* Parent (Put it inside) - Advanced or prefilled */}
              {(advanced || Boolean(parentTaskId)) && (
                <div>
                  <label className="block text-xs font-semibold text-main mb-1">
                    Put it inside (optional)
                    {isEditMode && (
                      <span className="ml-1.5 text-[11px] font-normal text-muted">
                        (cannot be changed after creation)
                      </span>
                    )}
                  </label>
                  <Select
                    className="w-full"
                    allowClear
                    showSearch
                    optionFilterProp="label"
                    disabled={isEditMode || validParentTasks.length === 0}
                    placeholder={
                      validParentTasks.length === 0
                        ? 'No valid parent items available for this type'
                        : 'None'
                    }
                    value={parentTaskId}
                    onChange={(val) => setParentTaskId(val ?? null)}
                    options={validParentTasks.map((t) => ({
                      value: t.id,
                      label: `${t.issueKey || `#${t.id}`} · ${t.title} (${getKindLabel(t.type, advanced)})`,
                    }))}
                  />
                </div>
              )}

              {/* Priority + Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-main mb-1">Priority</label>
                  <Select
                    className="w-full"
                    value={priority}
                    onChange={(val) => setPriority(val)}
                    options={[
                      { value: 'High', label: 'High' },
                      { value: 'Medium', label: 'Medium' },
                      { value: 'Low', label: 'Low' },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-main mb-1">Status</label>
                  <Select
                    className="w-full"
                    value={status}
                    onChange={(val) => setStatus(val)}
                    options={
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
                          ]
                    }
                  />
                </div>
              </div>

              {/* Dates */}
              {advanced ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-main mb-1">Start date</label>
                    <DatePicker
                      className="w-full"
                      format="DD-MM-YYYY"
                      value={startDate}
                      onChange={handleStartDateChange}
                      placeholder="Leave empty for unscheduled"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-main mb-1">End date</label>
                    <DatePicker
                      className="w-full"
                      format="DD-MM-YYYY"
                      value={dueDate}
                      onChange={handleDueDateChange}
                      placeholder="Leave empty for unscheduled"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-main mb-1">
                    Due date <span className="text-[11px] font-normal text-muted">(leave empty for unscheduled)</span>
                  </label>
                  <DatePicker
                    className="w-full"
                    format="DD-MM-YYYY"
                    value={dueDate}
                    onChange={handleDueDateChange}
                    placeholder="Pick a due date"
                  />
                </div>
              )}
              {dateRolledNote && (
                <div className="text-[11px] text-amber-600">
                  Weekend dates roll forward to the next working day (Monday).
                </div>
              )}

              {/* Advanced-only fields */}
              {advanced && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-main mb-1">Estimate (hours)</label>
                    <InputNumber
                      className="w-full"
                      min={0}
                      step={0.5}
                      value={estimateHours}
                      onChange={(val) => setEstimateHours(Number(val ?? 0))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-main mb-1">Story points</label>
                    <InputNumber
                      className="w-full"
                      min={0}
                      max={100}
                      value={storyPoints}
                      onChange={(val) => setStoryPoints(Number(val ?? 0))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-main mb-1">Sprint</label>
                    <Select
                      className="w-full"
                      allowClear
                      placeholder="Backlog"
                      value={sprintId}
                      onChange={(val) => setSprintId(val ?? null)}
                      options={sprints.map((s) => ({
                        value: s.id,
                        label: s.name,
                      }))}
                    />
                  </div>
                </div>
              )}

              {/* Checkboxes */}
              <div className="flex flex-wrap items-center gap-6 pt-1">
                <Checkbox
                  checked={needsApproval}
                  onChange={(e) => setNeedsApproval(e.target.checked)}
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-main">
                    <ShieldCheck size={14} className="text-amber-500" />
                    Needs approval before Done
                  </span>
                </Checkbox>

                {advanced && (
                  <Checkbox
                    checked={isBillable}
                    onChange={(e) => setIsBillable(e.target.checked)}
                  >
                    <span className="text-xs font-medium text-main">Billable time</span>
                  </Checkbox>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-main mb-1">
                  Notes / Description (optional)
                </label>
                <TextArea
                  rows={2}
                  placeholder="Add context, links, or acceptance criteria..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="step-assignee"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.16 }}
              className="space-y-4"
            >
              {/* Mode selector */}
              <Segmented
                block
                size="large"
                value={assignmentMode}
                onChange={(val) => setAssignmentMode(val as AssignmentMode)}
                options={[
                  {
                    value: 'single',
                    label: (
                      <span className="inline-flex items-center gap-2 font-semibold text-xs">
                        <User size={14} /> One person
                      </span>
                    ),
                  },
                  {
                    value: 'team',
                    label: (
                      <span className="inline-flex items-center gap-2 font-semibold text-xs">
                        <Users size={14} /> A team
                      </span>
                    ),
                  },
                ]}
              />

              {assignmentMode === 'single' ? (
                <div className="space-y-2">
                  {/* Nobody yet */}
                  <div
                    onClick={() => setSingleAssigneeId(null)}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      singleAssigneeId === null
                        ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                        : 'border-border/60 hover:border-border'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-main">Nobody yet</div>
                      <div className="text-xs text-muted">Assign later on the board</div>
                    </div>
                    {singleAssigneeId === null && <Check size={16} className="text-primary" />}
                  </div>

                  {/* Project members */}
                  <div className="space-y-1.5 max-h-[280px] overflow-y-auto pr-1">
                    {sortedProjectMembers.map((m) => {
                      const isMe = Number(m.userId) === Number(user?.id);
                      const isSelected = Number(singleAssigneeId) === Number(m.userId);
                      return (
                        <div
                          key={m.userId}
                          onClick={() => setSingleAssigneeId(Number(m.userId))}
                          className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${
                            isSelected
                              ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                              : 'border-border/60 hover:border-border'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar src={m.avatar} size={32}>
                              {(m.name || 'U').slice(0, 1).toUpperCase()}
                            </Avatar>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-main truncate">
                                {m.name} {isMe && <span className="text-xs text-primary font-bold">(me)</span>}
                              </div>
                              <div className="text-xs text-muted truncate">
                                {m.role ? m.role.charAt(0).toUpperCase() + m.role.slice(1) : 'Member'}
                                {m.email ? ` · ${m.email}` : ''}
                              </div>
                            </div>
                          </div>
                          {isSelected && <Check size={16} className="text-primary shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Team picker */}
                  {isLoadingTeams ? (
                    <div className="py-6 flex justify-center">
                      <Spin size="small" />
                    </div>
                  ) : teams.length === 0 ? (
                    <Empty description="No teams found" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {teams.map((t) => {
                        const isSel = Number(selectedTeamId) === Number(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setSelectedTeamId(Number(t.id))}
                            className={`text-left p-2.5 rounded-xl border transition-all ${
                              isSel
                                ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                                : 'border-border/60 hover:border-border bg-surface'
                            }`}
                          >
                            <div className="text-xs font-bold text-main truncate">{t.name}</div>
                            <div className="text-[11px] text-muted truncate mt-0.5">
                              {t.member_count ?? 0} members
                              {t.manager_name ? ` · Lead: ${t.manager_name}` : ''}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Selected team members */}
                  {selectedTeamId && (
                    <div className="rounded-xl border border-border/60 p-3 space-y-3 bg-surface/50">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="text-xs font-bold text-main">
                          {selectedTeam?.name} members
                        </div>
                        <Segmented
                          size="small"
                          value={teamScopeMode}
                          onChange={(v) => handleScopeToggle(v as TeamScopeMode)}
                          options={[
                            { value: 'all', label: `All ${selectedTeamMembers.length} members` },
                            { value: 'some', label: 'Only some of them' },
                          ]}
                        />
                      </div>

                      {isLoadingTeamMembers ? (
                        <div className="py-4 flex justify-center">
                          <Spin size="small" />
                        </div>
                      ) : selectedTeamMembers.length === 0 ? (
                        <div className="text-xs text-muted py-2">No members in this team.</div>
                      ) : (
                        <div className="space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
                          {selectedTeamMembers.map((member) => {
                            const uid = Number(member.id);
                            const isOnProject = projectMemberIdSet.has(uid);
                            const isDisabled = !isOnProject && !canManageMembers;
                            const isChecked = selectedTeamMemberIds.includes(uid);
                            const isLead = Number(selectedTeam?.manager_id) === uid;

                            return (
                              <Tooltip
                                key={uid}
                                title={
                                  isDisabled
                                    ? 'Not on this project; ask the lead to add them'
                                    : undefined
                                }
                              >
                                <div
                                  onClick={() => !isDisabled && handleToggleTeamMember(member)}
                                  className={`flex items-center justify-between p-2 rounded-lg border transition-all ${
                                    isDisabled
                                      ? 'opacity-50 cursor-not-allowed border-border/30 bg-surface'
                                      : isChecked
                                        ? 'border-primary/40 bg-primary/5 cursor-pointer'
                                        : 'border-border/40 hover:border-border cursor-pointer'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <Checkbox checked={isChecked} disabled={isDisabled} />
                                    <Avatar src={member.image_url} size={26}>
                                      {(member.name || member.username || 'U').slice(0, 1).toUpperCase()}
                                    </Avatar>
                                    <div className="min-w-0">
                                      <div className="text-xs font-semibold text-main truncate flex items-center gap-1.5">
                                        {member.name || member.username}
                                        {isLead && (
                                          <Tag color="gold" className="m-0 text-[10px] leading-tight px-1">
                                            Lead
                                          </Tag>
                                        )}
                                      </div>
                                      <div className="text-[11px] text-muted truncate">
                                        {member.designation || 'Team member'}
                                      </div>
                                    </div>
                                  </div>

                                  {!isOnProject && (
                                    <span className="shrink-0">
                                      {canManageMembers ? (
                                        <Tag
                                          color="blue"
                                          icon={<UserPlus size={10} />}
                                          className="m-0 inline-flex items-center gap-1 text-[10px]"
                                        >
                                          Will be added to the project
                                        </Tag>
                                      ) : (
                                        <Tag
                                          icon={<Lock size={10} />}
                                          className="m-0 inline-flex items-center gap-1 text-[10px]"
                                        >
                                          Not on project
                                        </Tag>
                                      )}
                                    </span>
                                  )}
                                </div>
                              </Tooltip>
                            );
                          })}
                        </div>
                      )}

                      {/* Accountable owner selector when 2 or more people are picked */}
                      {selectedTeamMemberIds.length >= 2 && (
                        <div className="pt-2 border-t border-border/50">
                          <label className="flex items-center gap-1.5 text-xs font-semibold text-main mb-1">
                            <Crown size={13} className="text-amber-500" />
                            Accountable owner (stored first, marked ★)
                          </label>
                          <Select
                            className="w-full"
                            value={ownerUserId}
                            onChange={(val) => setOwnerUserId(val)}
                            options={selectedTeamMemberIds.map((uid) => {
                              const tm = selectedTeamMembers.find((m) => Number(m.id) === Number(uid));
                              const isLead = Number(selectedTeam?.manager_id) === Number(uid);
                              return {
                                value: uid,
                                label: `${tm?.name || tm?.username || `User #${uid}`}${isLead ? ' (Team Lead)' : ''}`,
                              };
                            })}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Summary line */}
              <div className="rounded-xl bg-primary/5 border border-primary/20 px-3.5 py-2.5 text-xs font-medium text-main">
                {summaryLine}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 mt-4 border-t border-border/60">
        {step === 0 ? (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button type="primary" onClick={goToStep2} icon={<ArrowRight size={14} />} iconPosition="end">
              Next
            </Button>
          </>
        ) : (
          <>
            <Button onClick={() => setStep(0)} icon={<ArrowLeft size={14} />}>
              Back
            </Button>
            <div className="flex items-center gap-2">
              <Button
                type={isEditMode ? 'primary' : 'default'}
                loading={isSubmitting}
                onClick={() => handleSubmit(false)}
              >
                {isEditMode ? 'Save changes' : 'Create task'}
              </Button>
              {!isEditMode && (
                <Tooltip
                  title={
                    hasAnyAssignee
                      ? 'Create task with status In Progress and open it'
                      : 'Assign at least one person to start immediately'
                  }
                >
                  <Button
                    type="primary"
                    icon={<Play size={13} />}
                    loading={isSubmitting}
                    disabled={!hasAnyAssignee}
                    onClick={() => handleSubmit(true)}
                  >
                    Create and start
                  </Button>
                </Tooltip>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};
