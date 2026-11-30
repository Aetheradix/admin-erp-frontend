import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  Steps,
  Form,
  Input,
  Select,
  DatePicker,
  Button,
  Space,
  Tag,
  Avatar,
  Alert,
  Checkbox,
  Segmented,
  InputNumber,
  Empty,
  Spin,
  Badge,
  Tooltip,
  message,
} from 'antd';
import {
  Building2,
  Users,
  User,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  Crown,
  Briefcase,
  Layers,
  Check,
  Search,
  Sparkles,
  Plus,
  ChevronRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import dayjs from 'dayjs';
import { departmentService } from '@/services/departmentService';
import { projectService } from '@/services/projectService';
import { useAuth } from '@/hooks/useAuth';
import { useGetOrganizationHierarchyQuery } from '@/store/api/organizationApiSlice';
import {
  useCreateTaskRealMutation,
  useGetMilestonesQuery,
  useGetSprintsQuery,
} from '@/store/api/projectApiSlice';
import { useGetTeamsQuery, useGetTeamMembersQuery } from '@/store/api/teamsApiSlice';
import type { Team, TeamMember } from '@/store/api/teamsApiSlice';
import { EmployeeWorkloadCard } from '@/components/projects/EmployeeWorkloadCard';
import { ISSUE_TYPE_CONFIG, IssueTypeBadge } from '@/components/projects/IssueTypeBadge';
import type { Department, DepartmentMember } from '@/types/department';
import type { ProjectPhase } from '@/types/phase';
import type { ProjectTask } from '@/types/project';

const { TextArea } = Input;

interface SmartTaskCreateModalProps {
  visible: boolean;
  projectId: number;
  projectKey?: string;
  phases?: ProjectPhase[];
  tasks?: ProjectTask[];
  defaultParentTaskId?: number;
  defaultIssueType?: string;
  onClose: () => void;
  onSuccess: () => void;
}

type AssignmentMode = 'team' | 'single';
type DeptFilterMode = 'all' | 'with_members' | 'has_teams';

interface TeamMemberPanelProps {
  team: Team;
  selectedMemberIds: number[];
  onToggleMember: (member: TeamMember) => void;
  onSelectAllMembers: (members: TeamMember[], selectAll: boolean) => void;
  onSelectLeadOnly: (leadId: number) => void;
  onMembersLoaded?: (teamId: number, members: TeamMember[]) => void;
}

const TeamMemberPanel: React.FC<TeamMemberPanelProps> = ({
  team,
  selectedMemberIds,
  onToggleMember,
  onSelectAllMembers,
  onSelectLeadOnly,
  onMembersLoaded,
}) => {
  const { data: members = [], isLoading } = useGetTeamMembersQuery(team.id);
  const [memberSearch, setMemberSearch] = useState('');

  useEffect(() => {
    if (!isLoading && onMembersLoaded) {
      onMembersLoaded(team.id, members);
    }
  }, [isLoading, members, team.id, onMembersLoaded]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => {
      const name = (m.name || m.username || m.email || '').toLowerCase();
      const desig = (m.designation || '').toLowerCase();
      return name.includes(q) || desig.includes(q);
    });
  }, [members, memberSearch]);

  const allSelected =
    members.length > 0 && members.every((m) => selectedMemberIds.includes(m.id));
  const someSelected =
    members.some((m) => selectedMemberIds.includes(m.id)) && !allSelected;
  const hasLeadInTeam = Boolean(team.manager_id && members.some((m) => m.id === team.manager_id));

  if (isLoading) {
    return (
      <div className="py-3 px-4 flex items-center gap-2 text-xs text-muted">
        <Spin size="small" /> Loading team members...
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <div className="py-3 px-4 text-xs text-muted italic">
        No members are currently assigned to {team.name}.
      </div>
    );
  }

  return (
    <div className="mt-2.5 pt-2.5 border-t border-border-subtle space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Space size={8}>
          <Checkbox
            checked={allSelected}
            indeterminate={someSelected}
            onChange={(e) => onSelectAllMembers(members, e.target.checked)}
          >
            <span className="text-xs font-semibold text-foreground">
              Select All ({members.length})
            </span>
          </Checkbox>
          {hasLeadInTeam && team.manager_id && (
            <Button
              size="small"
              type="text"
              className="text-[11px] text-orange-600 hover:bg-orange-50 px-1.5 h-6"
              onClick={() => onSelectLeadOnly(team.manager_id!)}
            >
              Lead Only
            </Button>
          )}
        </Space>

        <div className="flex items-center gap-2">
          {members.length > 4 && (
            <Input
              size="small"
              allowClear
              prefix={<Search size={11} className="text-muted" />}
              placeholder="Filter members..."
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              className="w-36 rounded-lg text-xs"
            />
          )}
          <span className="text-[11px] text-muted">
            {members.filter((m) => selectedMemberIds.includes(m.id)).length} selected
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-0.5">
        {filteredMembers.map((member) => {
          const displayName = member.name || member.username || member.email || `User #${member.id}`;
          const isLead = team.manager_id === member.id;
          const isChecked = selectedMemberIds.includes(member.id);
          const workload = departmentService.getEmployeeWorkload(member.id);

          return (
            <div
              key={member.id}
              onClick={() => onToggleMember(member)}
              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border cursor-pointer transition-all ${isChecked
                ? 'border-orange-500/60 bg-orange-50/70 dark:bg-orange-500/10'
                : 'border-border-subtle bg-background hover:border-orange-300'
                }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Checkbox
                  checked={isChecked}
                  onClick={(e) => e.stopPropagation()}
                  onChange={() => onToggleMember(member)}
                />
                <Avatar
                  size={24}
                  src={member.image_url || member.image || undefined}
                  style={{ backgroundColor: isLead ? '#ea580c' : '#64748b', fontSize: 11 }}
                >
                  {displayName.charAt(0).toUpperCase()}
                </Avatar>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground truncate flex items-center gap-1">
                    <span>{displayName}</span>
                    {isLead && (
                      <Tag color="orange" className="text-[9px] leading-3.5 px-1 py-0 m-0">
                        Lead
                      </Tag>
                    )}
                  </div>
                  {member.designation && (
                    <div className="text-[10px] text-muted truncate">{member.designation}</div>
                  )}
                </div>
              </div>

              {workload && (
                <Tooltip title={`${workload.openTasks} open tasks (${workload.workloadLabel})`}>
                  <Tag
                    color={
                      workload.workloadLabel === 'Light'
                        ? 'success'
                        : workload.workloadLabel === 'Moderate'
                          ? 'processing'
                          : workload.workloadLabel === 'Heavy'
                            ? 'warning'
                            : 'error'
                    }
                    className="m-0 text-[9px] px-1.5 leading-4 shrink-0"
                  >
                    {workload.openTasks}t
                  </Tag>
                </Tooltip>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const SmartTaskCreateModal: React.FC<SmartTaskCreateModalProps> = ({
  visible,
  projectId,
  projectKey = 'PRJ',
  phases = [],
  tasks = [],
  defaultParentTaskId,
  defaultIssueType = 'task',
  onClose,
  onSuccess,
}) => {
  const { user } = useAuth();
  const { data: hierarchyData, isLoading: loadingHierarchy } = useGetOrganizationHierarchyQuery();
  const { data: allTeams = [], isLoading: loadingTeams } = useGetTeamsQuery();
  const { data: milestones = [] } = useGetMilestonesQuery(projectId, { skip: !projectId });
  const { data: sprints = [] } = useGetSprintsQuery(projectId, { skip: !projectId });
  const [createTaskReal, { isLoading: isCreatingTask }] = useCreateTaskRealMutation();

  // 2-step wizard state: 0 = Department, 1 = Assignment & Task Details
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [form] = Form.useForm();
  const selectedIssueType = Form.useWatch('type', form) || defaultIssueType || 'task';
  const watchedEstimate = Form.useWatch('estimateHours', form);

  // Step 1: Department Responsibility + Search/Filter state
  const [departments, setDepartments] = useState<Department[]>([]);
  const [deptSearch, setDeptSearch] = useState<string>('');
  const [deptFilter, setDeptFilter] = useState<DeptFilterMode>('all');
  const [selectedDeptId, setSelectedDeptId] = useState<number | undefined>();
  const [deptHead, setDeptHead] = useState<DepartmentMember | undefined>();
  const [deptMembers, setDeptMembers] = useState<DepartmentMember[]>([]);

  // Step 2: Assignment Mode state
  const [assignmentMode, setAssignmentMode] = useState<AssignmentMode>('team');
  const [showAllTeams, setShowAllTeams] = useState<boolean>(false);
  const [selectedTeamIds, setSelectedTeamIds] = useState<number[]>([]);
  const [selectedTeamMemberIds, setSelectedTeamMemberIds] = useState<number[]>([]);
  const [primaryTeamAssigneeId, setPrimaryTeamAssigneeId] = useState<number | undefined>();
  const [loadedTeamMembersMap, setLoadedTeamMembersMap] = useState<Record<number, TeamMember[]>>({});
  const [singleAssigneeId, setSingleAssigneeId] = useState<number | undefined>();

  // Sync live users/departments and reset state only when modal opens
  useEffect(() => {
    if (visible) {
      if (hierarchyData?.data) {
        departmentService.syncFromLiveUsers(
          hierarchyData.data.flatUsers || [],
          hierarchyData.data.departments || []
        );
      }
      setDepartments(departmentService.getDepartments());
      setCurrentStep(0);
      setDeptSearch('');
      setDeptFilter('all');
      setSelectedDeptId(undefined);
      setDeptHead(undefined);
      setDeptMembers([]);
      setAssignmentMode('team');
      setShowAllTeams(false);
      setSelectedTeamIds([]);
      setSelectedTeamMemberIds([]);
      setPrimaryTeamAssigneeId(undefined);
      setSingleAssigneeId(undefined);
      form.resetFields();
      form.setFieldsValue({
        type: defaultIssueType || 'task',
        parentTaskId: defaultParentTaskId,
        priority: 'Medium',
        taskStatus: 'Pending',
        estimateHours: 4,
        estimatePoints: 2,
        isBillable: true,
        needsApproval: false,
      });
    }
  }, [visible, form, hierarchyData, defaultIssueType, defaultParentTaskId]);

  const selectedDept = useMemo(
    () => departments.find((d) => d.id === selectedDeptId),
    [departments, selectedDeptId]
  );

  // Map department name -> teams for Step 1 inline preview & filtering
  const teamsByDeptName = useMemo(() => {
    const map = new Map<string, Team[]>();
    allTeams
      .filter((t) => t.status !== 'inactive')
      .forEach((t) => {
        const key = (t.department || '').trim().toLowerCase();
        if (!key) return;
        const list = map.get(key) || [];
        list.push(t);
        map.set(key, list);
      });
    return map;
  }, [allTeams]);

  const filteredDepartments = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    return departments.filter((dept) => {
      if (q) {
        const matchName = dept.name.toLowerCase().includes(q);
        const matchDesc = (dept.description || '').toLowerCase().includes(q);
        if (!matchName && !matchDesc) return false;
      }
      if (deptFilter === 'with_members' && dept.memberCount <= 0) return false;
      if (deptFilter === 'has_teams') {
        const deptTeams = teamsByDeptName.get(dept.name.trim().toLowerCase()) || [];
        if (deptTeams.length === 0) return false;
      }
      return true;
    });
  }, [departments, deptSearch, deptFilter, teamsByDeptName]);

  // Filter teams belonging to the selected department
  const departmentTeams = useMemo(() => {
    const active = allTeams.filter((t) => t.status !== 'inactive');
    if (showAllTeams || !selectedDept) return active;
    const deptNameNorm = selectedDept.name.trim().toLowerCase();
    return active.filter((t) => (t.department || '').trim().toLowerCase() === deptNameNorm);
  }, [allTeams, selectedDept, showAllTeams]);

  // All employees for single assignment fallback
  const allEmployees = useMemo(() => departmentService.getAllEmployees(), [departments]);

  const singleAssigneeOptions = useMemo(() => {
    return deptMembers.length > 0 ? deptMembers : allEmployees;
  }, [deptMembers, allEmployees]);

  const selectedSingleMember = useMemo(
    () =>
      singleAssigneeOptions.find((m) => m.userId === singleAssigneeId) ||
      allEmployees.find((m) => m.userId === singleAssigneeId),
    [singleAssigneeOptions, allEmployees, singleAssigneeId]
  );

  // Keep a flattened lookup of all selected team members for summary & primary assignee picker
  const selectedTeamMemberObjects = useMemo(() => {
    const map = new Map<number, TeamMember>();
    selectedTeamIds.forEach((tid) => {
      (loadedTeamMembersMap[tid] || []).forEach((m) => {
        if (selectedTeamMemberIds.includes(m.id)) {
          map.set(m.id, m);
        }
      });
    });
    return Array.from(map.values());
  }, [selectedTeamIds, loadedTeamMembersMap, selectedTeamMemberIds]);

  // Auto-select primary accountable assignee when team members change
  useEffect(() => {
    if (selectedTeamMemberIds.length === 0) {
      setPrimaryTeamAssigneeId(undefined);
      return;
    }
    if (primaryTeamAssigneeId && selectedTeamMemberIds.includes(primaryTeamAssigneeId)) {
      return;
    }
    const leadMatch = selectedTeamIds
      .map((tid) => allTeams.find((t) => t.id === tid)?.manager_id)
      .find((mid) => mid && selectedTeamMemberIds.includes(mid));
    setPrimaryTeamAssigneeId(leadMatch || selectedTeamMemberIds[0]);
  }, [selectedTeamMemberIds, primaryTeamAssigneeId, selectedTeamIds, allTeams]);

  const handleDeptSelect = (deptId: number) => {
    setSelectedDeptId(deptId);
    const head = departmentService.getDepartmentHead(deptId);
    setDeptHead(head);
    const members = departmentService.getDepartmentMembers(deptId);
    setDeptMembers(members);
    setSelectedTeamIds([]);
    setSelectedTeamMemberIds([]);
    setPrimaryTeamAssigneeId(undefined);
    setSingleAssigneeId(undefined);
    setShowAllTeams(false);
  };

  // Quick-jump from Step 1 team chip directly into Step 2 with that team pre-selected
  const handleQuickTeamJump = (deptId: number, teamId: number) => {
    handleDeptSelect(deptId);
    setAssignmentMode('team');
    setSelectedTeamIds([teamId]);
    setCurrentStep(1);
  };

  const handleToggleTeam = (team: Team) => {
    setSelectedTeamIds((prev) => {
      const exists = prev.includes(team.id);
      if (exists) {
        const otherSelectedMembers = new Set<number>();
        prev
          .filter((id) => id !== team.id)
          .forEach((tid) => {
            (loadedTeamMembersMap[tid] || []).forEach((m) => otherSelectedMembers.add(m.id));
          });
        const thisTeamMemberIds = new Set((loadedTeamMembersMap[team.id] || []).map((m) => m.id));
        setSelectedTeamMemberIds((curr) =>
          curr.filter((uid) => !thisTeamMemberIds.has(uid) || otherSelectedMembers.has(uid))
        );
        return prev.filter((id) => id !== team.id);
      }
      return [...prev, team.id];
    });
  };

  const handleMembersLoaded = React.useCallback((teamId: number, members: TeamMember[]) => {
    setLoadedTeamMembersMap((prev) => {
      if (prev[teamId] && prev[teamId].length === members.length) return prev;
      return { ...prev, [teamId]: members };
    });
  }, []);

  const handleToggleTeamMember = (member: TeamMember) => {
    setSelectedTeamMemberIds((prev) =>
      prev.includes(member.id) ? prev.filter((id) => id !== member.id) : [...prev, member.id]
    );
  };

  const handleSelectAllTeamMembers = (members: TeamMember[], selectAll: boolean) => {
    const ids = members.map((m) => m.id);
    setSelectedTeamMemberIds((prev) => {
      if (selectAll) {
        return Array.from(new Set([...prev, ...ids]));
      }
      const removeSet = new Set(ids);
      return prev.filter((id) => !removeSet.has(id));
    });
  };

  const handleSelectLeadOnly = (leadId: number) => {
    setSelectedTeamMemberIds((prev) => Array.from(new Set([...prev, leadId])));
    setPrimaryTeamAssigneeId(leadId);
  };

  // Quick date preset helper
  const applyDatePreset = (daysOffset: number) => {
    const start = form.getFieldValue('startDate') || dayjs();
    form.setFieldsValue({
      startDate: start,
      dueDate: dayjs(start).add(daysOffset, 'day'),
    });
  };

  const handleSubmit = async (keepOpenForAnother = false) => {
    if (isCreatingTask) return;

    if (assignmentMode === 'team') {
      if (selectedTeamIds.length === 0) {
        message.warning('Please select at least one team in Team Assignment mode.');
        return;
      }
      if (selectedTeamMemberIds.length === 0) {
        message.warning('Please select at least one team member to assign this task.');
        return;
      }
    } else if (!singleAssigneeId) {
      message.warning('Please select an individual employee to assign this task.');
      return;
    }

    try {
      const values = await form.validateFields();
      const startDateStr = values.startDate
        ? dayjs(values.startDate).format('YYYY-MM-DD')
        : undefined;
      const dueDateStr = values.dueDate
        ? dayjs(values.dueDate).format('YYYY-MM-DD')
        : undefined;

      const primaryAssigneeId =
        assignmentMode === 'team'
          ? primaryTeamAssigneeId || selectedTeamMemberIds[0]
          : singleAssigneeId;

      const assigneeIdsPayload =
        assignmentMode === 'team'
          ? Array.from(new Set([primaryAssigneeId!, ...selectedTeamMemberIds]))
          : [singleAssigneeId!];

      const teamIdsPayload = assignmentMode === 'team' ? selectedTeamIds : [];

      const primaryEmp = primaryAssigneeId
        ? departmentService.getEmployeeById(primaryAssigneeId)
        : undefined;

      const primaryTeamObj =
        assignmentMode === 'team' && selectedTeamIds.length > 0
          ? allTeams.find((t) => t.id === selectedTeamIds[0])
          : undefined;

      const selPhase = phases.find((p) => p.id === values.phaseId);

      try {
        await createTaskReal({
          task_title: values.title.trim(),
          task_description: values.description?.trim() || values.title.trim(),
          task_type: values.type || defaultIssueType || 'task',
          parent_task_id: values.parentTaskId || defaultParentTaskId || null,
          milestone_id: values.milestoneId || null,
          sprint_id: values.sprintId || null,
          priority: values.priority || 'Medium',
          task_status: values.taskStatus || 'Pending',
          start_date: startDateStr,
          due_date: dueDateStr,
          estimate_hours: values.estimateHours ?? 4,
          estimate_points: values.estimatePoints ?? 2,
          is_billable: values.isBillable !== false,
          project_id: projectId,
          allocated_to: primaryAssigneeId || (user?.id as number) || 1,
          allocated_by: (user?.id as number) || 1,
          department_id: selectedDeptId || primaryEmp?.departmentId,
          reporting_manager_id: primaryEmp?.reportingManagerId || primaryTeamObj?.manager_id,
          dept_head_id: deptHead?.userId,
          labels: values.labels || [],
          team_id: teamIdsPayload[0] || undefined,
          team_ids: teamIdsPayload,
          assignee_ids: assigneeIdsPayload,
          remark: values.needsApproval ? 'Requires approval before Done' : undefined,
        }).unwrap();
      } catch (apiErr) {
        console.warn('Backend task create notice (persisting locally):', apiErr);
        projectService.createTaskWithOwnership({
          projectId,
          title: values.title.trim(),
          description: values.description?.trim(),
          type: values.type || 'task',
          priority: values.priority || 'Medium',
          startDate: startDateStr,
          dueDate: dueDateStr,
          phaseId: values.phaseId,
          phaseName: selPhase?.name,
          milestoneId: values.milestoneId,
          createdById: user?.id || 1,
          createdByName: user?.username || 'Authenticated User',
          assignedById: user?.id || 1,
          assignedByName: user?.username || 'Authenticated User',
          assignedToId: primaryAssigneeId,
          assignedToName: primaryEmp?.userName,
          reportingManagerId: primaryEmp?.reportingManagerId,
          reportingManagerName: primaryEmp?.reportingManagerName,
          deptHeadId: deptHead?.userId,
          deptHeadName: deptHead?.userName,
          departmentId: selectedDeptId,
          departmentName: selectedDept?.name,
          collaboratorIds: assigneeIdsPayload.filter((id) => id !== primaryAssigneeId),
        });
      }

      const targetLabel =
        assignmentMode === 'team'
          ? `${selectedTeamIds.length} team${selectedTeamIds.length > 1 ? 's' : ''} (${selectedTeamMemberIds.length} member${selectedTeamMemberIds.length > 1 ? 's' : ''})`
          : primaryEmp?.userName || 'Employee';

      message.success(`Task created and assigned to ${targetLabel}!`);
      onSuccess();

      if (keepOpenForAnother) {
        form.setFieldsValue({
          title: '',
          description: '',
          labels: [],
        });
      } else {
        onClose();
      }
    } catch {
      message.error('Please fill in all required task details.');
    }
  };

  const steps = [
    {
      title: 'Department',
      icon: <Building2 size={15} />,
    },
    {
      title: 'Assignment & Task Details',
      icon: <Users size={15} />,
    },
  ];

  const primaryAssigneeObj = useMemo(() => {
    const id =
      assignmentMode === 'team'
        ? primaryTeamAssigneeId || selectedTeamMemberIds[0]
        : singleAssigneeId;
    return id ? departmentService.getEmployeeById(id) : undefined;
  }, [assignmentMode, primaryTeamAssigneeId, selectedTeamMemberIds, singleAssigneeId]);

  return (
    <Modal
      title={
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-lg bg-orange-500/10 text-orange-600 flex items-center justify-center">
            <Building2 size={16} />
          </span>
          <div>
            <div className="text-sm font-bold text-foreground leading-tight">
              Smart Task Assignment ({projectKey})
            </div>
            <div className="text-[11px] font-normal text-muted">
              Assign department ownership, team or individual responsibility, and task schedule
            </div>
          </div>
        </div>
      }
      open={visible}
      onCancel={onClose}
      width={880}
      centered
      destroyOnClose={false}
      styles={{
        body: {
          maxHeight: 'calc(100vh - 220px)',
          overflowY: 'auto',
          paddingTop: 12,
          paddingBottom: 12,
        },
      }}
      footer={
        <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
          <div>
            {currentStep === 1 && (
              <Button
                icon={<ArrowLeft size={14} />}
                onClick={() => setCurrentStep(0)}
                className="rounded-xl"
              >
                Back
              </Button>
            )}
          </div>
          <Space wrap>
            <Button onClick={onClose} className="rounded-xl">
              Cancel
            </Button>
            {currentStep === 0 ? (
              <Button
                type="primary"
                disabled={!selectedDeptId}
                onClick={() => setCurrentStep(1)}
                style={{
                  backgroundColor: selectedDeptId ? '#ea580c' : undefined,
                  borderColor: selectedDeptId ? '#ea580c' : undefined,
                }}
                className="rounded-xl font-bold inline-flex items-center gap-1.5"
              >
                <span>Next</span>
                <ArrowRight size={14} />
              </Button>
            ) : (
              <>
                <Button
                  icon={<Plus size={14} />}
                  onClick={() => handleSubmit(true)}
                  loading={isCreatingTask}
                  className="rounded-xl font-semibold"
                >
                  Create & Add Another
                </Button>
                <Button
                  type="primary"
                  icon={<CheckCircle2 size={14} />}
                  onClick={() => handleSubmit(false)}
                  loading={isCreatingTask}
                  style={{ backgroundColor: '#ea580c', borderColor: '#ea580c' }}
                  className="rounded-xl font-bold"
                >
                  Create Task
                </Button>
              </>
            )}
          </Space>
        </div>
      }
    >
      {/* 2-Step Progress Indicator */}
      <Steps current={currentStep} items={steps} size="small" className="mb-4 px-2" />

      <AnimatePresence mode="wait">
        {/* ═══════════════════════════════════════════════════════════════════════
            STEP 1: DEPARTMENT RESPONSIBILITY
        ═══════════════════════════════════════════════════════════════════════ */}
        {currentStep === 0 && (
          <motion.div
            key="step-1"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.16 }}
            className="space-y-3.5"
          >
            <Alert
              type="warning"
              showIcon
              style={{
                backgroundColor: 'rgba(249, 115, 22, 0.06)',
                borderColor: 'rgba(249, 115, 22, 0.25)',
              }}
              message={
                <span className="font-bold text-foreground">
                  Step 1: Department Responsibility
                </span>
              }
              description={
                <span className="text-xs text-muted">
                  Select which department is responsible for delivering this task. Click a card to
                  preview its members & teams, or double-click to jump straight to Step 2.
                </span>
              }
            />

            {/* Search & Quick Filters */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <Input
                allowClear
                prefix={<Search size={14} className="text-muted" />}
                placeholder="Search departments..."
                value={deptSearch}
                onChange={(e) => setDeptSearch(e.target.value)}
                className="sm:w-64 rounded-xl"
              />
              <Segmented
                size="small"
                value={deptFilter}
                onChange={(val) => setDeptFilter(val as DeptFilterMode)}
                options={[
                  { label: `All (${departments.length})`, value: 'all' },
                  {
                    label: `With Members (${departments.filter((d) => d.memberCount > 0).length})`,
                    value: 'with_members',
                  },
                  { label: 'Has Teams', value: 'has_teams' },
                ]}
              />
            </div>

            {loadingHierarchy && departments.length === 0 ? (
              <div className="py-10 flex justify-center">
                <Spin tip="Loading departments..." />
              </div>
            ) : filteredDepartments.length === 0 ? (
              <Empty
                description="No departments match your filter."
                className="py-8"
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredDepartments.map((dept) => {
                  const isSelected = selectedDeptId === dept.id;
                  const head = departmentService.getDepartmentHead(dept.id);
                  const headName = head?.userName || dept.headUserName;
                  const deptTeamsList = teamsByDeptName.get(dept.name.trim().toLowerCase()) || [];
                  const previewMembers = isSelected
                    ? departmentService.getDepartmentMembers(dept.id)
                    : [];

                  return (
                    <div
                      key={dept.id}
                      onClick={() => handleDeptSelect(dept.id)}
                      onDoubleClick={() => {
                        handleDeptSelect(dept.id);
                        setCurrentStep(1);
                      }}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all flex flex-col justify-between gap-2.5 ${
                        isSelected
                          ? 'sm:col-span-2 border-orange-500 bg-orange-50/70 dark:bg-orange-500/10 shadow-xs'
                          : 'border-border-subtle bg-background hover:border-orange-300 hover:bg-surface-subtle/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div
                            className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? 'border-orange-500 bg-orange-500 text-white'
                                : 'border-border-subtle bg-background'
                            }`}
                          >
                            {isSelected && <Check size={12} strokeWidth={3} />}
                          </div>
                          <div className="min-w-0">
                            <div
                              className={`text-sm font-bold leading-snug ${
                                isSelected ? 'text-orange-600' : 'text-foreground'
                              }`}
                            >
                              {dept.name}
                            </div>
                            <div className="text-xs text-muted mt-0.5 line-clamp-1">
                              {dept.description || `${dept.name} department`}
                            </div>
                            {headName && (
                              <div className="flex items-center gap-1.5 text-[11px] text-muted mt-1">
                                <Crown size={12} className="text-amber-500 shrink-0" />
                                <span>
                                  Head: <strong className="text-foreground">{headName}</strong>
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 flex flex-col items-end gap-1">
                          <Tag
                            color={dept.memberCount > 0 ? 'blue' : 'default'}
                            className="m-0 font-semibold text-[11px] px-2 py-0.5 rounded-md"
                          >
                            {dept.memberCount} {dept.memberCount === 1 ? 'Member' : 'Members'}
                          </Tag>
                          {deptTeamsList.length > 0 && (
                            <span className="text-[10px] text-muted">
                              {deptTeamsList.length} {deptTeamsList.length === 1 ? 'team' : 'teams'}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Inline Member & Quick-Team Preview on Selection */}
                      {isSelected && (previewMembers.length > 0 || deptTeamsList.length > 0) && (
                        <div className="pt-2.5 border-t border-orange-500/20 flex flex-wrap items-center justify-between gap-2">
                          {previewMembers.length > 0 && (
                            <div className="flex items-center gap-2">
                              <Avatar.Group
                                max={{
                                  count: 5,
                                  style: {
                                    fontSize: 10,
                                    width: 24,
                                    height: 24,
                                    lineHeight: '24px',
                                    backgroundColor: '#ea580c',
                                  },
                                }}
                                size={24}
                              >
                                {previewMembers.map((m) => (
                                  <Tooltip
                                    key={m.userId}
                                    title={`${m.userName}${m.designation ? ` · ${m.designation}` : ''}`}
                                  >
                                    <Avatar size={24} style={{ backgroundColor: '#64748b', fontSize: 10 }}>
                                      {m.userName.charAt(0).toUpperCase()}
                                    </Avatar>
                                  </Tooltip>
                                ))}
                              </Avatar.Group>
                              <span className="text-[11px] text-muted">ready to assign</span>
                            </div>
                          )}

                          {deptTeamsList.length > 0 && (
                            <div
                              className="flex flex-wrap items-center gap-1.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="text-[10px] font-semibold text-muted uppercase tracking-wider">
                                Quick jump:
                              </span>
                              {deptTeamsList.map((tm) => (
                                <Button
                                  key={tm.id}
                                  size="small"
                                  onClick={() => handleQuickTeamJump(dept.id, tm.id)}
                                  className="rounded-lg text-[11px] h-6 px-2 border-orange-300 text-orange-700 hover:bg-orange-100 inline-flex items-center gap-1"
                                >
                                  <span>{tm.name}</span>
                                  <ChevronRight size={11} />
                                </Button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {selectedDeptId && deptMembers.length === 0 && (
              <Alert
                type="warning"
                showIcon
                icon={<AlertTriangle size={16} />}
                message="No members currently mapped to this department"
                description="You can still proceed to Step 2 and assign a cross-functional team or an individual employee from the organization directory."
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══════════════════════════════════════════════════════════════════════
          STEP 2: ASSIGNMENT MODE + TASK DETAILS
          (Kept mounted so form state stays intact on Back/Next)
      ═══════════════════════════════════════════════════════════════════════ */}
      <div style={{ display: currentStep === 1 ? 'block' : 'none' }} className="space-y-4">
        {/* Live Ownership Chain Breadcrumb */}
        <div className="px-3.5 py-2 rounded-xl bg-orange-50/70 dark:bg-orange-500/10 border border-orange-500/25 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-orange-700 dark:text-orange-400 inline-flex items-center gap-1">
            <Sparkles size={12} /> Chain:
          </span>
          <Tag color="orange" className="m-0 font-semibold">
            {selectedDept?.name || 'Department'}
          </Tag>
          <ChevronRight size={12} className="text-muted" />
          {assignmentMode === 'team' ? (
            <>
              <Tag color="blue" className="m-0">
                {selectedTeamIds.length > 0
                  ? `${selectedTeamIds.length} Team${selectedTeamIds.length > 1 ? 's' : ''}`
                  : 'Select Team'}
              </Tag>
              <ChevronRight size={12} className="text-muted" />
              <Tag color="green" className="m-0">
                {selectedTeamMemberIds.length > 0
                  ? `${selectedTeamMemberIds.length} Member${selectedTeamMemberIds.length > 1 ? 's' : ''}`
                  : 'Select Members'}
              </Tag>
            </>
          ) : (
            <Tag color="green" className="m-0">
              {selectedSingleMember ? selectedSingleMember.userName : 'Select Employee'}
            </Tag>
          )}
          {primaryAssigneeObj && (
            <>
              <ChevronRight size={12} className="text-muted" />
              <span className="text-[11px] text-muted">
                Lead/Mgr:{' '}
                <strong className="text-foreground">
                  {primaryAssigneeObj.reportingManagerName || deptHead?.userName || 'Dept Head'}
                </strong>
              </span>
            </>
          )}
        </div>

        {/* Assignment Mode Section */}
        <div className="p-4 rounded-2xl border border-border-subtle bg-surface-subtle/30 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-black text-foreground">
                Step 2: Assign Task & Task Details
              </div>
              <div className="text-xs text-muted">
                Choose Team Assignment or Single Assignment, then configure task fields below.
              </div>
            </div>

            <Segmented
              value={assignmentMode}
              onChange={(val) => setAssignmentMode(val as AssignmentMode)}
              options={[
                {
                  label: (
                    <span className="inline-flex items-center gap-1.5 px-1 font-semibold text-xs">
                      <Users size={13} /> Team Assignment
                    </span>
                  ),
                  value: 'team',
                },
                {
                  label: (
                    <span className="inline-flex items-center gap-1.5 px-1 font-semibold text-xs">
                      <User size={13} /> Single Assignment
                    </span>
                  ),
                  value: 'single',
                },
              ]}
            />
          </div>

          {/* ── OPTION A: TEAM ASSIGNMENT ── */}
          {assignmentMode === 'team' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground">
                  Select Team ({departmentTeams.length})
                </span>
                {allTeams.length > departmentTeams.length && !showAllTeams && (
                  <Button
                    type="link"
                    size="small"
                    onClick={() => setShowAllTeams(true)}
                    className="text-xs p-0 h-auto"
                  >
                    Show all organization teams ({allTeams.length})
                  </Button>
                )}
                {showAllTeams && (
                  <Button
                    type="link"
                    size="small"
                    onClick={() => setShowAllTeams(false)}
                    className="text-xs p-0 h-auto"
                  >
                    Filter to {selectedDept?.name}
                  </Button>
                )}
              </div>

              {loadingTeams ? (
                <div className="py-6 flex justify-center">
                  <Spin size="small" />
                </div>
              ) : departmentTeams.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-border-subtle bg-background text-center space-y-2">
                  <div className="text-xs text-muted">
                    No teams found under <strong>{selectedDept?.name}</strong>.
                  </div>
                  <Space>
                    {allTeams.length > 0 && (
                      <Button size="small" onClick={() => setShowAllTeams(true)}>
                        Browse All Teams ({allTeams.length})
                      </Button>
                    )}
                    <Button
                      size="small"
                      type="primary"
                      ghost
                      onClick={() => setAssignmentMode('single')}
                    >
                      Switch to Single Assignment
                    </Button>
                  </Space>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {departmentTeams.map((team) => {
                    const isTeamSelected = selectedTeamIds.includes(team.id);

                    return (
                      <div
                        key={team.id}
                        className={`p-3 rounded-xl border transition-all ${isTeamSelected
                          ? 'border-orange-500 bg-background shadow-xs'
                          : 'border-border-subtle bg-background hover:border-orange-300'
                          }`}
                      >
                        <div
                          onClick={() => handleToggleTeam(team)}
                          className="flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Checkbox
                              checked={isTeamSelected}
                              onClick={(e) => e.stopPropagation()}
                              onChange={() => handleToggleTeam(team)}
                            />
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: team.color || '#ea580c' }}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-foreground flex items-center gap-2 flex-wrap">
                                <span>{team.name}</span>
                                {team.department && (
                                  <Tag bordered={false} className="text-[10px] m-0">
                                    {team.department}
                                  </Tag>
                                )}
                              </div>
                              <div className="text-[11px] text-muted">
                                Team Lead:{' '}
                                <strong className="text-foreground">
                                  {team.manager_name || 'Unassigned'}
                                </strong>
                              </div>
                            </div>
                          </div>

                          <Badge
                            count={`${team.member_count ?? 0} members`}
                            style={{
                              backgroundColor: isTeamSelected ? '#ea580c' : '#64748b',
                              fontSize: 10,
                            }}
                          />
                        </div>

                        {isTeamSelected && (
                          <TeamMemberPanel
                            team={team}
                            selectedMemberIds={selectedTeamMemberIds}
                            onToggleMember={handleToggleTeamMember}
                            onSelectAllMembers={handleSelectAllTeamMembers}
                            onSelectLeadOnly={handleSelectLeadOnly}
                            onMembersLoaded={handleMembersLoaded}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Primary Accountable Assignee & Team Assignment Summary */}
              {selectedTeamIds.length > 0 && selectedTeamMemberIds.length > 0 && (
                <div className="p-3 rounded-xl bg-orange-50/70 dark:bg-orange-500/10 border border-orange-500/30">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="font-bold text-orange-700 dark:text-orange-400">
                        Assignment Summary:
                      </span>{' '}
                      <span className="text-foreground">
                        {selectedTeamIds.length} team{selectedTeamIds.length > 1 ? 's' : ''} ·{' '}
                        {selectedTeamMemberIds.length} member
                        {selectedTeamMemberIds.length > 1 ? 's' : ''} selected
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-muted shrink-0">
                        Primary Assignee:
                      </span>
                      <Select
                        size="small"
                        className="min-w-44"
                        value={primaryTeamAssigneeId}
                        onChange={(val) => setPrimaryTeamAssigneeId(val)}
                        options={selectedTeamMemberObjects.map((m) => ({
                          value: m.id,
                          label: m.name || m.username || m.email,
                        }))}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── OPTION B: SINGLE ASSIGNMENT ── */}
          {assignmentMode === 'single' && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1.5">
                  Select Assignee{' '}
                  <span className="text-muted font-normal">
                    (
                    {deptMembers.length > 0
                      ? `${selectedDept?.name} members`
                      : 'All organization employees'}
                    )
                  </span>
                </label>
                <Select
                  showSearch
                  allowClear
                  optionFilterProp="label"
                  placeholder="Search employee by name or designation..."
                  className="w-full"
                  size="large"
                  value={singleAssigneeId}
                  onChange={(val) => setSingleAssigneeId(val)}
                  options={singleAssigneeOptions.map((emp) => {
                    const wl = departmentService.getEmployeeWorkload(emp.userId);
                    return {
                      value: emp.userId,
                      label: `${emp.userName}${emp.designation ? ` — ${emp.designation}` : ''}${wl ? ` (${wl.openTasks} open · ${wl.workloadLabel})` : ''}`,
                    };
                  })}
                />
              </div>

              {selectedSingleMember && (
                <div className="space-y-2.5">
                  <div className="p-3.5 rounded-xl border border-orange-500/40 bg-background flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar size={40} style={{ backgroundColor: '#ea580c', fontWeight: 700 }}>
                        {selectedSingleMember.userName.charAt(0).toUpperCase()}
                      </Avatar>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-foreground truncate">
                          {selectedSingleMember.userName}
                        </div>
                        <div className="text-xs text-muted flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1">
                            <Briefcase size={11} />
                            {selectedSingleMember.designation || 'Team Member'}
                          </span>
                          <span>·</span>
                          <span>{selectedSingleMember.departmentName}</span>
                          {selectedSingleMember.teamName && (
                            <>
                              <span>·</span>
                              <Tag className="m-0 text-[10px]">{selectedSingleMember.teamName}</Tag>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-xs text-right shrink-0">
                      <div className="text-[10px] uppercase tracking-wider text-muted font-semibold">
                        Reporting Manager
                      </div>
                      <div className="font-semibold text-foreground">
                        {selectedSingleMember.reportingManagerName ||
                          deptHead?.userName ||
                          'Department Head'}
                      </div>
                    </div>
                  </div>

                  <EmployeeWorkloadCard userId={selectedSingleMember.userId} />
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── TASK DETAILS SECTION (Preserves all Screenshot 1 + Jira Issue fields) ── */}
        <div className="p-4 rounded-2xl border border-border-subtle bg-background">
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border-subtle">
            <Layers size={14} className="text-orange-600" />
            <span className="text-xs font-black uppercase tracking-wider text-foreground">
              Task Details
            </span>
          </div>

          <Form
            form={form}
            layout="vertical"
            initialValues={{
              priority: 'Medium',
              taskStatus: 'Pending',
              type: defaultIssueType || 'task',
              parentTaskId: defaultParentTaskId,
              estimateHours: 4,
              estimatePoints: 2,
              isBillable: true,
              needsApproval: false,
            }}
          >
            {/* Issue Type & Title */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Form.Item name="type" label="Issue Type" className="mb-3">
                <Select
                  onChange={() => {
                    form.setFieldValue('parentTaskId', undefined);
                  }}
                >
                  {(['epic', 'story', 'task', 'bug', 'subtask'] as const).map((it) => (
                    <Select.Option key={it} value={it}>
                      <Space size={6}>
                        <IssueTypeBadge type={it} compact />
                        <span>{ISSUE_TYPE_CONFIG[it].label}</span>
                      </Space>
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item
                name="title"
                label="Task Title"
                rules={[{ required: true, message: 'Please enter a task title' }]}
                className="sm:col-span-2 mb-3"
              >
                <Input placeholder="What needs doing?" />
              </Form.Item>
            </div>

            {/* Milestone & Parent Task */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Form.Item name="milestoneId" label="Milestone" className="mb-3">
                <Select
                  allowClear
                  placeholder="No milestone"
                  options={milestones.map((m) => ({
                    value: m.id,
                    label: m.name,
                  }))}
                />
              </Form.Item>

              <Form.Item name="parentTaskId" label="Parent Task (Optional)" className="mb-3">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  disabled={
                    (ISSUE_TYPE_CONFIG[selectedIssueType]?.allowedParents || []).length === 0
                  }
                  placeholder={
                    (ISSUE_TYPE_CONFIG[selectedIssueType]?.allowedParents || []).length === 0
                      ? 'Top-level issue (no parent)'
                      : `None (${(ISSUE_TYPE_CONFIG[selectedIssueType]?.allowedParents || []).map((p) => p.toUpperCase()).join(' / ')})`
                  }
                  options={tasks
                    .filter((t) =>
                      (ISSUE_TYPE_CONFIG[selectedIssueType]?.allowedParents || []).includes(
                        String(t.type || 'task').toLowerCase() as never
                      )
                    )
                    .map((t) => ({
                      value: t.id,
                      label: `${t.issueKey || `${projectKey}-${t.keyNumber}`} — ${t.title}`,
                    }))}
                />
              </Form.Item>
            </div>

            {/* Description */}
            <Form.Item name="description" label="Description" className="mb-3">
              <TextArea
                rows={2}
                placeholder="Provide details, acceptance criteria, or technical constraints..."
              />
            </Form.Item>

            {/* Priority & Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Form.Item name="priority" label="Priority" className="mb-3">
                <Select>
                  <Select.Option value="High">
                    <Tag color="red">High</Tag> Priority
                  </Select.Option>
                  <Select.Option value="Medium">
                    <Tag color="orange">Medium</Tag> Priority
                  </Select.Option>
                  <Select.Option value="Low">
                    <Tag color="blue">Low</Tag> Priority
                  </Select.Option>
                </Select>
              </Form.Item>

              <Form.Item name="taskStatus" label="Status" className="mb-3">
                <Select>
                  <Select.Option value="Pending">To Do</Select.Option>
                  <Select.Option value="In Progress">In Progress</Select.Option>
                  <Select.Option value="In Review">In Review</Select.Option>
                  <Select.Option value="Completed">Done</Select.Option>
                </Select>
              </Form.Item>
            </div>

            {/* Start Date & End Date + Quick Presets */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Form.Item name="startDate" label="Start Date" className="mb-2">
                <DatePicker style={{ width: '100%' }} format="DD-MM-YYYY" />
              </Form.Item>

              <Form.Item
                name="dueDate"
                label={
                  <div className="flex items-center justify-between w-full gap-2">
                    <span>End Date</span>
                    <Space size={4}>
                      {[
                        { label: 'Today', days: 0 },
                        { label: '+3d', days: 3 },
                        { label: '+1w', days: 7 },
                      ].map((preset) => (
                        <Button
                          key={preset.label}
                          type="link"
                          size="small"
                          onClick={() => applyDatePreset(preset.days)}
                          className="text-[10px] px-1.5 h-4 leading-4 text-orange-600 bg-orange-50 rounded"
                        >
                          {preset.label}
                        </Button>
                      ))}
                    </Space>
                  </div>
                }
                className="mb-2"
              >
                <DatePicker style={{ width: '100%' }} format="DD-MM-YYYY" />
              </Form.Item>
            </div>

            {/* Estimate (Hours) & Story Points + Quick Estimate Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Form.Item
                name="estimateHours"
                label={
                  <div className="flex items-center justify-between w-full gap-2">
                    <span>Estimate (Hours)</span>
                    <Space size={4}>
                      {[1, 2, 4, 8].map((hrs) => (
                        <Button
                          key={hrs}
                          type="link"
                          size="small"
                          onClick={() => form.setFieldValue('estimateHours', hrs)}
                          className={`text-[10px] px-1.5 h-4 leading-4 rounded ${
                            watchedEstimate === hrs
                              ? 'bg-orange-500 text-white'
                              : 'bg-surface-elevated text-muted'
                          }`}
                        >
                          {hrs}h
                        </Button>
                      ))}
                    </Space>
                  </div>
                }
                className="mb-3"
              >
                <InputNumber min={0} max={1000} style={{ width: '100%' }} />
              </Form.Item>

              <Form.Item name="estimatePoints" label="Story Points" className="mb-3">
                <InputNumber min={0} max={100} style={{ width: '100%' }} />
              </Form.Item>
            </div>

            {/* Sprint & Phase */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Form.Item name="sprintId" label="Sprint" className="mb-3">
                <Select
                  allowClear
                  placeholder="Backlog"
                  options={sprints.map((s) => ({
                    value: s.id,
                    label: s.name,
                  }))}
                />
              </Form.Item>

              <Form.Item name="phaseId" label="Project Phase" className="mb-3">
                <Select placeholder="Assign to phase (optional)" allowClear>
                  {phases.map((p) => (
                    <Select.Option key={p.id} value={p.id}>
                      {p.name}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </div>

            {/* Labels */}
            <Form.Item name="labels" label="Labels" className="mb-3">
              <Select mode="tags" placeholder="Add labels (e.g. frontend, api)..." allowClear />
            </Form.Item>

            {/* Needs Approval Before Done & Billable Time */}
            <div className="flex flex-wrap items-center gap-6 pt-1">
              <Form.Item name="needsApproval" valuePropName="checked" className="mb-0">
                <Checkbox>Needs Approval Before Done</Checkbox>
              </Form.Item>

              <Form.Item name="isBillable" valuePropName="checked" className="mb-0">
                <Checkbox>Billable Time</Checkbox>
              </Form.Item>
            </div>
          </Form>
        </div>
      </div>
    </Modal>
  );
};
