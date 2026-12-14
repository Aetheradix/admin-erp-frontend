import { Spin, Timeline } from 'antd';
import type { ProjectActivity } from '@/store/api/projectApiSlice';

interface TaskDrawerActivityTabProps {
  activityLog: ProjectActivity[];
  isLoading: boolean;
  fallbackTaskTitle: string;
}

function parseActivityJson(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw !== 'string') return raw as Record<string, unknown>;
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function formatActivitySummary(entry: ProjectActivity, fallbackTitle: string): string {
  const nv = parseActivityJson(entry.new_value);
  const ov = parseActivityJson(entry.old_value);

  switch (entry.action) {
    case 'task_created':
    case 'issue_created':
      return `Created "${String(nv.task_title || fallbackTitle)}"`;
    case 'task_status_changed':
      return `Status changed from ${String(ov.task_status || '?')} → ${String(nv.task_status || '?')}`;
    case 'task_submitted_for_approval':
      return 'Sent for approval (moved to In Review)';
    case 'task_updated':
      return 'Task details updated';
    case 'task_reassigned':
    case 'task_handed_to':
      return 'Assignee changed';
    case 'owner_changed':
      return 'Accountable owner changed';
    case 'issue_type_changed':
      return `Type changed from ${String(ov.task_type || '?')} → ${String(nv.task_type || '?')}`;
    case 'task_started':
      return 'Task started (In Progress)';
    case 'project_member_added_via_team':
      return 'New member(s) added to project via team assignment';
    default:
      return entry.action?.replace(/_/g, ' ') ?? 'activity';
  }
}

function getActivityDotColor(action?: string): string {
  if (action?.includes('status') || action?.includes('submitted')) return 'orange';
  if (action?.includes('created')) return 'green';
  if (action?.includes('deleted')) return 'red';
  return 'blue';
}

export function TaskDrawerActivityTab({
  activityLog,
  isLoading,
  fallbackTaskTitle,
}: TaskDrawerActivityTabProps) {
  if (isLoading) {
    return (
      <div className="pt-2 py-8 flex justify-center">
        <Spin size="small" />
      </div>
    );
  }

  if (activityLog.length === 0) {
    return (
      <div className="pt-2 text-center py-8 text-xs text-muted">
        No activity recorded for this task yet.
      </div>
    );
  }

  return (
    <div className="pt-2">
      <Timeline
        items={activityLog.map((entry) => {
          const ts = entry.created_at
            ? new Date(entry.created_at).toLocaleString('en-IN', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })
            : '';

          return {
            color: getActivityDotColor(entry.action),
            children: (
              <div className="text-xs">
                <div className="font-semibold text-foreground">
                  {formatActivitySummary(entry, fallbackTaskTitle)}
                </div>
                <div className="text-muted mt-0.5">
                  by {entry.actor_name || 'System'} · {ts}
                </div>
              </div>
            ),
          };
        })}
      />
    </div>
  );
}
