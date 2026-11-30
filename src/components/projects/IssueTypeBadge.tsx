import { Tag, Tooltip } from 'antd';
import { Zap, Bookmark, CheckSquare, Bug, GitBranch, Sparkles, ShieldCheck } from 'lucide-react';
import type { ProjectTaskType } from '@/types/project';

export const ISSUE_TYPE_CONFIG: Record<
  string,
  {
    label: string;
    color: string;
    bgClass: string;
    textClass: string;
    icon: typeof CheckSquare;
    allowedChildren: ProjectTaskType[];
    allowedParents: ProjectTaskType[];
  }
> = {
  epic: {
    label: 'Epic',
    color: 'purple',
    bgClass: 'bg-purple-500/15 border-purple-500/30',
    textClass: 'text-purple-500',
    icon: Zap,
    allowedChildren: ['story', 'bug'],
    allowedParents: [],
  },
  story: {
    label: 'Story',
    color: 'green',
    bgClass: 'bg-emerald-500/15 border-emerald-500/30',
    textClass: 'text-emerald-500',
    icon: Bookmark,
    allowedChildren: ['task', 'bug'],
    allowedParents: ['epic'],
  },
  task: {
    label: 'Task',
    color: 'blue',
    bgClass: 'bg-blue-500/15 border-blue-500/30',
    textClass: 'text-blue-500',
    icon: CheckSquare,
    allowedChildren: ['subtask'],
    allowedParents: ['story'],
  },
  bug: {
    label: 'Bug',
    color: 'red',
    bgClass: 'bg-rose-500/15 border-rose-500/30',
    textClass: 'text-rose-500',
    icon: Bug,
    allowedChildren: [],
    allowedParents: ['epic', 'story'],
  },
  subtask: {
    label: 'Subtask',
    color: 'cyan',
    bgClass: 'bg-cyan-500/15 border-cyan-500/30',
    textClass: 'text-cyan-500',
    icon: GitBranch,
    allowedChildren: [],
    allowedParents: ['task'],
  },
  feature: {
    label: 'Feature',
    color: 'geekblue',
    bgClass: 'bg-indigo-500/15 border-indigo-500/30',
    textClass: 'text-indigo-500',
    icon: Sparkles,
    allowedChildren: ['subtask'],
    allowedParents: ['story'],
  },
  approval: {
    label: 'Approval',
    color: 'gold',
    bgClass: 'bg-amber-500/15 border-amber-500/30',
    textClass: 'text-amber-500',
    icon: ShieldCheck,
    allowedChildren: [],
    allowedParents: ['story', 'epic'],
  },
};

export function getIssueTypeConfig(type?: string) {
  const norm = String(type || 'task').toLowerCase().trim();
  return ISSUE_TYPE_CONFIG[norm] || ISSUE_TYPE_CONFIG.task;
}

interface IssueTypeBadgeProps {
  type?: string;
  compact?: boolean;
}

export function IssueTypeBadge({ type = 'task', compact = false }: IssueTypeBadgeProps) {
  const cfg = getIssueTypeConfig(type);
  const Icon = cfg.icon;

  if (compact) {
    return (
      <Tooltip title={cfg.label}>
        <span
          className={`inline-flex items-center justify-center w-5 h-5 rounded border ${cfg.bgClass} ${cfg.textClass} shrink-0`}
        >
          <Icon size={12} />
        </span>
      </Tooltip>
    );
  }

  return (
    <Tag
      color={cfg.color}
      className="m-0 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md"
    >
      <Icon size={11} />
      <span>{cfg.label}</span>
    </Tag>
  );
}
