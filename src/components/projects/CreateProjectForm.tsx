import React, { useState, useMemo } from 'react';
import {
  Form,
  Input,
  Select,
  Button,
  Row,
  Col,
  Tag,
  Checkbox,
  Avatar,
  Space,
  Collapse,
  Badge,
  Tooltip,
  Alert,
} from 'antd';
import { Users, UserCheck, Building2, Plus, X } from 'lucide-react';
import { departmentService } from '@/services/departmentService';
import { EmployeeSelector } from './EmployeeSelector';
import { useGetTeamsQuery, useGetTeamMembersQuery } from '@/store/api/teamsApiSlice';
import type { Team } from '@/store/api/teamsApiSlice';
import { useGetOrganizationHierarchyQuery } from '@/store/api/organizationApiSlice';
import { getIsoDateOffset } from '@/utils/date';

const { TextArea } = Input;
const { Panel } = Collapse;

export interface TeamAssignment {
  team_id: number;
  team_name: string;
  team_lead_id?: number;
  member_ids: number[];
}

export interface CreateProjectFormValues {
  project_name: string;
  project_key?: string;
  description?: string;
  department_id?: number;
  owner_user_id?: number;
  project_manager_id?: number;
  team_lead_id?: number;
  start_date?: string;
  end_date?: string;
  methodology?: string;
  // Team & Member assignment
  team_ids?: number[];
  individual_member_ids?: number[];
  teams?: TeamAssignment[];
}

interface TeamSelectorRowProps {
  team: Team;
  onRemove: () => void;
  assignment: TeamAssignment;
  onMemberToggle: (memberId: number) => void;
  onSelectAll: (memberIds: number[]) => void;
}

function TeamSelectorRow({ team, onRemove, assignment, onMemberToggle, onSelectAll }: TeamSelectorRowProps) {
  const { data: members = [], isLoading } = useGetTeamMembersQuery(team.id);

  const memberIds = members.map((m) => m.id);
  const allSelected = memberIds.length > 0 && memberIds.every((id) => assignment.member_ids.includes(id));

  return (
    <div className="p-3 rounded-xl border border-border-subtle bg-surface-subtle/40 mb-2">
      <div className="flex items-center justify-between mb-2">
        <Space size={6}>
          <span
            className="w-2.5 h-2.5 rounded-full inline-block"
            style={{ backgroundColor: team.color || '#6366f1' }}
          />
          <span className="text-xs font-bold text-foreground">{team.name}</span>
          {team.department && (
            <Tag bordered={false} className="text-[10px] m-0 bg-surface-elevated text-muted">
              {team.department}
            </Tag>
          )}
          <Badge
            count={assignment.member_ids.length}
            style={{ backgroundColor: 'var(--primary)', fontSize: 9 }}
            showZero
          />
        </Space>
        <Button
          type="text"
          size="small"
          icon={<X size={12} />}
          onClick={onRemove}
          className="text-muted hover:text-red-500"
        />
      </div>

      {isLoading ? (
        <span className="text-[11px] text-muted">Loading members...</span>
      ) : members.length === 0 ? (
        <span className="text-[11px] text-muted italic">No members in this team</span>
      ) : (
        <>
          <div className="flex items-center gap-2 mb-2">
            <Checkbox
              checked={allSelected}
              indeterminate={assignment.member_ids.length > 0 && !allSelected}
              onChange={(e) => {
                if (e.target.checked) {
                  onSelectAll(memberIds);
                } else {
                  onSelectAll([]);
                }
              }}>
              <span className="text-[11px] font-semibold">Select All ({members.length})</span>
            </Checkbox>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {members.map((member) => (
              <Checkbox
                key={member.id}
                checked={assignment.member_ids.includes(member.id)}
                onChange={() => onMemberToggle(member.id)}
                className="text-[11px]">
                <Space size={4}>
                  <Avatar size={16} style={{ fontSize: 9, backgroundColor: 'var(--primary)' }}>
                    {((member.name || member.username || '?')[0]).toUpperCase()}
                  </Avatar>
                  <span className="text-[11px] text-foreground">
                    {member.name || member.username}
                  </span>
                  {member.designation && (
                    <span className="text-[9px] text-muted">({member.designation})</span>
                  )}
                </Space>
              </Checkbox>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

interface CreateProjectFormProps {
  onFinish: (values: CreateProjectFormValues) => void;
  onCancel?: () => void;
  loading?: boolean;
}

export const CreateProjectForm: React.FC<CreateProjectFormProps> = ({
  onFinish,
  onCancel,
  loading = false,
}) => {
  const [form] = Form.useForm();
  const departments = departmentService.getDepartments();

  // Load live employees for individual member selector
  const { data: hierarchyData } = useGetOrganizationHierarchyQuery();
  const allEmployees = useMemo(() => {
    if (hierarchyData?.data?.flatUsers?.length) {
      departmentService.syncFromLiveUsers(
        hierarchyData.data.flatUsers,
        hierarchyData.data.departments || []
      );
    }
    return departmentService.getAllEmployees();
  }, [hierarchyData]);

  // Team assignment state
  const { data: allTeams = [] } = useGetTeamsQuery();
  const [selectedTeamIds, setSelectedTeamIds] = useState<number[]>([]);
  const [teamAssignments, setTeamAssignments] = useState<Record<number, TeamAssignment>>({});
  const [individualMemberIds, setIndividualMemberIds] = useState<number[]>([]);

  const availableTeams = useMemo(
    () => allTeams.filter((t) => !selectedTeamIds.includes(t.id) && t.status !== 'inactive'),
    [allTeams, selectedTeamIds]
  );

  const handleAddTeam = (teamId: number) => {
    const team = allTeams.find((t) => t.id === teamId);
    if (!team) return;
    setSelectedTeamIds((prev) => [...prev, teamId]);
    setTeamAssignments((prev) => ({
      ...prev,
      [teamId]: { team_id: teamId, team_name: team.name, member_ids: [] },
    }));
  };

  const handleRemoveTeam = (teamId: number) => {
    setSelectedTeamIds((prev) => prev.filter((id) => id !== teamId));
    setTeamAssignments((prev) => {
      const next = { ...prev };
      delete next[teamId];
      return next;
    });
  };

  const handleMemberToggle = (teamId: number, memberId: number) => {
    setTeamAssignments((prev) => {
      const existing = prev[teamId];
      if (!existing) return prev;
      const isSelected = existing.member_ids.includes(memberId);
      return {
        ...prev,
        [teamId]: {
          ...existing,
          member_ids: isSelected
            ? existing.member_ids.filter((id) => id !== memberId)
            : [...existing.member_ids, memberId],
        },
      };
    });
  };

  const handleSelectAll = (teamId: number, memberIds: number[]) => {
    setTeamAssignments((prev) => ({
      ...prev,
      [teamId]: { ...prev[teamId], member_ids: memberIds },
    }));
  };

  const totalAssignedMembers = useMemo(() => {
    const teamMemberCount = Object.values(teamAssignments).reduce(
      (sum, a) => sum + a.member_ids.length,
      0
    );
    return teamMemberCount + individualMemberIds.length;
  }, [teamAssignments, individualMemberIds]);

  const [defaultDates] = useState(() => ({
    start_date: getIsoDateOffset(0),
    end_date: getIsoDateOffset(45),
  }));

  const handleSubmit = (values: CreateProjectFormValues) => {
    const teams = Object.values(teamAssignments);
    const payload: CreateProjectFormValues = {
      ...values,
      team_ids: selectedTeamIds,
      individual_member_ids: individualMemberIds,
      teams,
    };
    onFinish(payload);
  };

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleSubmit}
      initialValues={{
        methodology: 'scrum',
        ...defaultDates,
      }}>

      {/* ── SECTION 1: Project Basics ── */}
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-3 pb-1 border-b border-border-subtle">
          <Building2 size={14} className="text-primary" />
          <span className="text-xs font-black uppercase tracking-wider text-foreground">
            Project Details
          </span>
        </div>

        <Form.Item
          name="project_name"
          label="Project Name"
          rules={[{ required: true, message: 'Please enter project name' }]}>
          <Input placeholder="e.g. Cedar Client Portal & Billing Suite" className="rounded-xl" />
        </Form.Item>

        <Row gutter={12}>
          <Col span={12}>
            <Form.Item
              name="project_key"
              label="Project Key (2–5 chars)"
              rules={[{ required: true, message: 'Enter a project key' }]}>
              <Input
                maxLength={10}
                placeholder="e.g. CDR"
                className="rounded-xl font-mono uppercase"
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="department_id" label="Department">
              <Select
                placeholder="Select department"
                allowClear
                options={departments.map((d) => ({
                  value: d.id,
                  label: d.name,
                }))}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="description" label="Scope & Description">
          <TextArea
            rows={3}
            placeholder="Scope, deliverables, key targets..."
            className="rounded-xl"
          />
        </Form.Item>

        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="start_date" label="Start Date">
              <Input type="date" className="rounded-xl" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="end_date" label="Target Due Date">
              <Input type="date" className="rounded-xl" />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="methodology" label="Methodology">
          <Select
            options={[
              { value: 'scrum', label: 'Scrum' },
              { value: 'kanban', label: 'Kanban' },
              { value: 'waterfall', label: 'Waterfall' },
              { value: 'timeline_first', label: 'Timeline First' },
            ]}
          />
        </Form.Item>
      </div>

      {/* ── SECTION 2: Ownership ── */}
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-3 pb-1 border-b border-border-subtle">
          <UserCheck size={14} className="text-primary" />
          <span className="text-xs font-black uppercase tracking-wider text-foreground">
            Ownership & Leadership
          </span>
        </div>

        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="owner_user_id" label="Project Owner">
              <EmployeeSelector placeholder="Select Project Owner" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="project_manager_id" label="Project Manager">
              <EmployeeSelector placeholder="Select Delivery Manager" />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="team_lead_id" label="Team Lead">
          <EmployeeSelector placeholder="Select Team Lead (optional)" />
        </Form.Item>
      </div>

      {/* ── SECTION 3: Team & Member Assignment ── */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-3 pb-1 border-b border-border-subtle">
          <div className="flex items-center gap-2">
            <Users size={14} className="text-primary" />
            <span className="text-xs font-black uppercase tracking-wider text-foreground">
              Team & Member Assignment
            </span>
          </div>
          {totalAssignedMembers > 0 && (
            <Badge
              count={totalAssignedMembers}
              style={{ backgroundColor: 'var(--primary)' }}
              overflowCount={99}>
              <span className="text-[11px] text-muted pr-1">members assigned</span>
            </Badge>
          )}
        </div>

        {/* Add Team */}
        <div className="flex items-center gap-2 mb-3">
          <Select
            placeholder="Add a team to this project..."
            showSearch
            optionFilterProp="label"
            className="flex-1"
            value={undefined}
            onChange={handleAddTeam}
            options={availableTeams.map((t) => ({
              value: t.id,
              label: t.name,
            }))}
            notFoundContent={
              allTeams.length === 0
                ? 'No teams found'
                : 'All teams already added'
            }
          />
          <Tooltip title="Add a team to this project. You can then select which team members to include.">
            <Button icon={<Plus size={13} />} className="rounded-xl shrink-0">
              Add Team
            </Button>
          </Tooltip>
        </div>

        {/* Team Assignments */}
        {selectedTeamIds.length > 0 ? (
          <div className="space-y-1 mb-3">
            {selectedTeamIds.map((teamId) => {
              const team = allTeams.find((t) => t.id === teamId);
              if (!team || !teamAssignments[teamId]) return null;
              return (
                <TeamSelectorRow
                  key={teamId}
                  team={team}
                  assignment={teamAssignments[teamId]}
                  onRemove={() => handleRemoveTeam(teamId)}
                  onMemberToggle={(memberId) => handleMemberToggle(teamId, memberId)}
                  onSelectAll={(memberIds) => handleSelectAll(teamId, memberIds)}
                />
              );
            })}
          </div>
        ) : (
          <div className="text-center py-4 text-[11px] text-muted border border-dashed border-border-subtle rounded-xl mb-3">
            No teams added yet. Select a team above to assign members.
          </div>
        )}

        {/* Individual Members (outside teams) */}
        <Collapse
          ghost
          size="small"
          className="border border-border-subtle rounded-xl overflow-hidden">
          <Panel
            header={
              <span className="text-xs font-semibold text-foreground flex items-center gap-2">
                <UserCheck size={13} className="text-primary" />
                Add Individual Members
                {individualMemberIds.length > 0 && (
                  <Badge
                    count={individualMemberIds.length}
                    style={{ backgroundColor: 'var(--primary)', fontSize: 9 }}
                  />
                )}
              </span>
            }
            key="individual">
            <Form.Item
              label={
                <span className="text-[11px] text-muted">
                  Members outside of teams (e.g. contractors, cross-functional leads)
                </span>
              }
              className="mb-0">
              <Select
                mode="multiple"
                placeholder="Search and add individual members..."
                showSearch
                optionFilterProp="label"
                allowClear
                value={individualMemberIds}
                onChange={(val) => setIndividualMemberIds(val as number[])}
                options={allEmployees.map((e) => ({
                  value: e.userId,
                  label: `${e.userName} (${e.designation || e.departmentName || ''})`,
                }))}
              />
            </Form.Item>
          </Panel>
        </Collapse>

        {/* Assignment Summary */}
        {totalAssignedMembers > 0 && (
          <Alert
            type="info"
            showIcon={false}
            className="mt-3 rounded-xl text-[11px]"
            message={
              <Space wrap size={4}>
                <span className="font-semibold">Assignment Summary:</span>
                {selectedTeamIds.length > 0 && (
                  <span>
                    {selectedTeamIds.length} team{selectedTeamIds.length > 1 ? 's' : ''} (
                    {Object.values(teamAssignments).reduce((s, a) => s + a.member_ids.length, 0)} members)
                  </span>
                )}
                {individualMemberIds.length > 0 && (
                  <span>{individualMemberIds.length} individual member{individualMemberIds.length > 1 ? 's' : ''}</span>
                )}
                <span className="font-bold text-primary">= {totalAssignedMembers} total</span>
              </Space>
            }
          />
        )}
      </div>

      {/* ── Footer ── */}
      <div className="flex justify-end gap-2 pt-3 border-t border-border-subtle mt-4">
        {onCancel && (
          <Button onClick={onCancel} className="rounded-xl">
            Cancel
          </Button>
        )}
        <Button
          type="primary"
          htmlType="submit"
          loading={loading}
          className="rounded-xl font-bold shadow-xs">
          Create Project
        </Button>
      </div>
    </Form>
  );
};
