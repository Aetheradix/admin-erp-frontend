import { Avatar, Button, Descriptions, Divider, Input, Tag, Tooltip } from 'antd';
import {
  Building2,
  Calendar,
  Clock,
  Crown,
  ShieldCheck,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import type { ProjectTask } from '@/types/project';
import { EmployeeSelector, type ResolvedEmployeeOrg } from '../EmployeeSelector';
import { PriorityTag } from '../PriorityTag';
import { StatusTag } from '../StatusTag';

const { TextArea } = Input;

interface TaskDrawerDetailsTabProps {
  task: ProjectTask;
  canEdit: boolean;
  editingDesc: boolean;
  descValue: string;
  isUpdatingTask: boolean;
  resolvedOrg: {
    reportingManagerName: string | null;
    deptHeadName: string | null;
    departmentName: string | null;
  };
  onStartEditDesc: (initial: string) => void;
  onCancelEditDesc: () => void;
  onDescChange: (val: string) => void;
  onSaveDesc: () => void;
  onAssigneeChange: (newUserId: number | undefined, empMeta?: ResolvedEmployeeOrg) => void;
}

export function TaskDrawerDetailsTab({
  task,
  canEdit,
  editingDesc,
  descValue,
  isUpdatingTask,
  resolvedOrg,
  onStartEditDesc,
  onCancelEditDesc,
  onDescChange,
  onSaveDesc,
  onAssigneeChange,
}: TaskDrawerDetailsTabProps) {
  return (
    <div className="space-y-6 pt-2">
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-muted uppercase tracking-wider">Description</span>
          {!editingDesc && canEdit && (
            <Button
              type="link"
              size="small"
              onClick={() => onStartEditDesc(task.description || '')}
            >
              Edit
            </Button>
          )}
        </div>
        {editingDesc && canEdit ? (
          <div>
            <TextArea
              rows={4}
              value={descValue}
              onChange={(e) => onDescChange(e.target.value)}
              placeholder="Add a detailed description..."
              className="rounded-xl"
            />
            <div className="flex justify-end gap-2 mt-2">
              <Button size="small" disabled={isUpdatingTask} onClick={onCancelEditDesc}>
                Cancel
              </Button>
              <Button
                size="small"
                type="primary"
                loading={isUpdatingTask}
                disabled={isUpdatingTask}
                onClick={onSaveDesc}
              >
                Save
              </Button>
            </div>
          </div>
        ) : (
          <div
            onClick={() => canEdit && onStartEditDesc(task.description || '')}
            className={`p-3 rounded-xl bg-surface-subtle text-xs text-foreground min-h-[60px] whitespace-pre-wrap ${
              canEdit ? 'cursor-pointer hover:bg-surface-elevated transition-colors' : ''
            }`}
          >
            {task.description || (
              <span className="text-muted italic">
                {canEdit ? 'Click to add description...' : 'No description provided'}
              </span>
            )}
          </div>
        )}
      </div>

      <Divider className="my-2" />

      <div>
        <span className="text-xs font-bold text-muted uppercase tracking-wider block mb-3">
          Assignment &amp; Reporting Structure
        </span>
        <div className="p-4 rounded-xl border border-border-subtle bg-surface-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted flex items-center gap-1.5">
              <User size={13} className="text-primary" /> Assignee:
            </span>
            <div className="w-56">
              <EmployeeSelector
                value={task.assignedToId || undefined}
                fallbackLabel={task.assignedToId ? task.assignedToName : undefined}
                onChange={onAssigneeChange}
                placeholder="Not assigned"
                disabled={!canEdit}
                size="small"
              />
            </div>
          </div>

          {task.assignees && task.assignees.length >= 2 && (
            <div className="flex items-start justify-between text-xs">
              <span className="text-muted flex items-center gap-1.5 mt-0.5">
                <Users size={13} className="text-primary" />
                {task.teamName ? `Team: ${task.teamName}` : 'Also assigned:'}
              </span>
              <div className="flex flex-col items-end gap-1">
                {task.assignees.map((a) => {
                  const isOwner = task.ownerUserId
                    ? Number(a.user_id) === Number(task.ownerUserId)
                    : Boolean(a.is_primary);
                  return (
                    <span
                      key={a.user_id}
                      className="flex items-center gap-1 font-semibold text-foreground"
                    >
                      <Avatar size={16} src={a.image_url || undefined} className="shrink-0">
                        {(a.username || '?')[0].toUpperCase()}
                      </Avatar>
                      {a.username}
                      {isOwner && (
                        <Tooltip title="Accountable owner">
                          <Crown size={11} className="text-amber-500 cursor-default" />
                        </Tooltip>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between text-xs">
            <span className="text-muted flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-primary" /> Reporting Manager:
            </span>
            {resolvedOrg.reportingManagerName ? (
              <span className="font-semibold text-foreground">{resolvedOrg.reportingManagerName}</span>
            ) : (
              <span className="text-muted">Not assigned</span>
            )}
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-muted flex items-center gap-1.5">
              <UserCheck size={13} className="text-primary" /> Department Head:
            </span>
            {resolvedOrg.deptHeadName ? (
              <span className="font-semibold text-foreground">{resolvedOrg.deptHeadName}</span>
            ) : (
              <span className="text-muted">Not assigned</span>
            )}
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-muted flex items-center gap-1.5">
              <Building2 size={13} className="text-primary" /> Department:
            </span>
            {resolvedOrg.departmentName ? (
              <Tag color="blue" className="m-0 text-xs">
                {resolvedOrg.departmentName}
              </Tag>
            ) : (
              <span className="text-muted">Not assigned</span>
            )}
          </div>
        </div>
      </div>

      <Divider className="my-2" />

      <Descriptions column={2} size="small" bordered>
        <Descriptions.Item label="Start Date">
          <span className="text-xs flex items-center gap-1">
            <Calendar size={12} className="text-muted" />
            {task.startDate || 'Not specified'}
          </span>
        </Descriptions.Item>
        <Descriptions.Item label="Due Date">
          <span className="text-xs flex items-center gap-1 font-semibold text-primary">
            <Clock size={12} />
            {task.dueDate || 'No due date'}
          </span>
        </Descriptions.Item>
        <Descriptions.Item label="Priority">
          <PriorityTag priority={task.priority} />
        </Descriptions.Item>
        <Descriptions.Item label="Status">
          <StatusTag status={task.status} />
        </Descriptions.Item>
      </Descriptions>
    </div>
  );
}
