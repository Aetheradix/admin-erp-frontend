import React from 'react';
import { Button, Drawer, Input, Popconfirm, Select, Space, Tabs } from 'antd';
import { Pencil, Trash2 } from 'lucide-react';
import { projectService } from '@/services/projectService';
import type { ProjectTask } from '@/types/project';
import { IssueTypeBadge } from './IssueTypeBadge';
import { StatusTag } from './StatusTag';
import { TaskDrawerActivityTab } from './task-drawer/TaskDrawerActivityTab';
import { TaskDrawerCommentsTab } from './task-drawer/TaskDrawerCommentsTab';
import { TaskDrawerDetailsTab } from './task-drawer/TaskDrawerDetailsTab';
import { useTaskDrawer } from './task-drawer/useTaskDrawer';

interface TaskDrawerProps {
  task: ProjectTask | null;
  open: boolean;
  onClose: () => void;
  onTaskUpdated?: () => void;
  onEditTask?: (task: ProjectTask) => void;
  canEdit?: boolean;
  advanced?: boolean;
}

export const TaskDrawer: React.FC<TaskDrawerProps> = ({
  task,
  open,
  onClose,
  onTaskUpdated,
  onEditTask,
  canEdit = true,
  advanced = true,
}) => {
  const drawer = useTaskDrawer({ task, open, canEdit, onClose, onTaskUpdated });

  if (!task) return null;

  const currentStatus = task.status;
  const wfStatuses = projectService.getTaskStatuses(task.projectId ?? undefined);
  const statusNames = wfStatuses.map((s) => s.name);
  if (!statusNames.includes('Blocked')) statusNames.push('Blocked');
  if (currentStatus && !statusNames.includes(currentStatus)) statusNames.unshift(currentStatus);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={640}
      destroyOnClose
      styles={{
        header: { padding: '16px 24px', borderBottom: '1px solid var(--border-subtle, #f0f0f0)' },
        body: { padding: '24px' },
      }}
      title={
        <div className="flex items-center justify-between gap-4 w-full pr-4">
          <div className="flex items-center gap-2">
            <IssueTypeBadge type={task.type || 'task'} compact advanced={advanced} />
            <span className="font-mono text-xs font-bold text-primary px-2 py-0.5 rounded bg-primary/10">
              {task.issueKey || `TSK-${task.id}`}
            </span>
            <StatusTag status={currentStatus} />
          </div>

          <Space size={8}>
            <Select
              size="small"
              disabled={!canEdit}
              value={currentStatus}
              onChange={drawer.handleStatusChange}
              className="w-32"
              options={statusNames.map((name) => ({
                value: name,
                label: name,
                disabled: name === 'In Review' && !task.needs_approval && currentStatus !== 'In Review',
              }))}
            />
            <Select
              size="small"
              disabled={!canEdit}
              value={task.priority}
              onChange={drawer.handlePriorityChange}
              className="w-28"
              options={[
                { value: 'High', label: 'High' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Low', label: 'Low' },
              ]}
            />
          </Space>
        </div>
      }
      extra={
        <Space size={4}>
          {onEditTask && canEdit && (
            <Button
              size="small"
              icon={<Pencil size={13} />}
              onClick={() => onEditTask(task)}
              className="rounded-lg text-xs font-semibold"
            >
              Edit task
            </Button>
          )}
          {canEdit && (
            <Popconfirm
              title="Delete Task"
              description="Are you sure you want to delete this task?"
              onConfirm={drawer.handleDeleteTask}
              okText="Delete"
              okButtonProps={{ danger: true }}
            >
              <Button type="text" danger icon={<Trash2 size={16} />} title="Delete Task" />
            </Popconfirm>
          )}
        </Space>
      }
    >
      <div className="mb-6">
        {drawer.editingTitle && canEdit ? (
          <Input
            value={drawer.titleValue}
            onChange={(e) => drawer.setTitleValue(e.target.value)}
            onBlur={drawer.handleSaveTitle}
            onPressEnter={drawer.handleSaveTitle}
            disabled={drawer.isUpdatingTask}
            autoFocus
            className="text-lg font-bold"
          />
        ) : (
          <h2
            onClick={() => {
              if (!canEdit) return;
              drawer.setTitleValue(task.title);
              drawer.setEditingTitle(true);
            }}
            className={`text-lg font-black text-foreground flex items-center gap-2 ${
              canEdit ? 'cursor-pointer hover:text-primary transition-colors' : ''
            }`}
            title={canEdit ? 'Click to edit title' : undefined}
          >
            {task.title}
          </h2>
        )}
      </div>

      <Tabs
        activeKey={drawer.activeTab}
        onChange={drawer.setActiveTab}
        items={[
          {
            key: 'details',
            label: 'Details',
            children: (
              <TaskDrawerDetailsTab
                task={task}
                canEdit={canEdit}
                editingDesc={drawer.editingDesc}
                descValue={drawer.descValue}
                isUpdatingTask={drawer.isUpdatingTask}
                resolvedOrg={drawer.resolvedOrg}
                onStartEditDesc={(initial) => {
                  drawer.setDescValue(initial);
                  drawer.setEditingDesc(true);
                }}
                onCancelEditDesc={() => drawer.setEditingDesc(false)}
                onDescChange={drawer.setDescValue}
                onSaveDesc={drawer.handleSaveDesc}
                onAssigneeChange={drawer.handleAssigneeChange}
              />
            ),
          },
          {
            key: 'comments',
            label: `Comments (${drawer.liveComments.length || task.commentCount || 0})`,
            children: (
              <TaskDrawerCommentsTab
                comments={drawer.liveComments}
                isLoading={drawer.isLoadingComments}
                newComment={drawer.newComment}
                isAddingComment={drawer.isAddingComment}
                onCommentChange={drawer.setNewComment}
                onAddComment={drawer.handleAddComment}
              />
            ),
          },
          {
            key: 'activity',
            label: 'Activity History',
            children: (
              <TaskDrawerActivityTab
                activityLog={drawer.activityLog}
                isLoading={drawer.isLoadingActivity}
                fallbackTaskTitle={task.title}
              />
            ),
          },
        ]}
      />
    </Drawer>
  );
};
