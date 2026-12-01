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
    allowedChildren: ['subtask'],
    allowedParents: ['epic', 'story'],
  },
  subtask: {
    label: 'Subtask',
    color: 'cyan',
    bgClass: 'bg-cyan-500/15 border-cyan-500/30',
    textClass: 'text-cyan-500',
    icon: GitBranch,
    allowedChildren: [],
    allowedParents: ['task', 'bug'],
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

export const KIND_LABELS: Record<string, { simple: string; tooltip: string; emoji: string }> = {
  epic: { simple: 'Goal', tooltip: 'Goal (Epic)', emoji: '🎯' },
  story: { simple: 'Part', tooltip: 'Part (Story)', emoji: '🧩' },
  task: { simple: 'Task', tooltip: 'Task', emoji: '' },
  bug: { simple: 'Problem', tooltip: 'Problem (Bug)', emoji: '🐞' },
  subtask: { simple: 'Small task', tooltip: 'Small task', emoji: '' },
};

export function getKindLabel(type?: string, advanced = true) {
  const norm = String(type || 'task').toLowerCase().trim();
  if (!advanced && KIND_LABELS[norm]) {
    return KIND_LABELS[norm].simple;
  }
  return getIssueTypeConfig(norm).label;
}

export function getIssueTypeConfig(type?: string) {
  const norm = String(type || 'task').toLowerCase().trim();
  return ISSUE_TYPE_CONFIG[norm] || ISSUE_TYPE_CONFIG.task;
}

interface IssueTypeBadgeProps {
  type?: string;
  compact?: boolean;
  advanced?: boolean;
}

export function IssueTypeBadge({ type = 'task', compact = false, advanced = true }: IssueTypeBadgeProps) {
  const norm = String(type || 'task').toLowerCase().trim();
  const cfg = getIssueTypeConfig(norm);
  const Icon = cfg.icon;
  const simpleInfo = KIND_LABELS[norm];
  const displayLabel = !advanced && simpleInfo ? simpleInfo.simple : cfg.label;
  const tooltipTitle = !advanced && simpleInfo ? simpleInfo.tooltip : cfg.label;

  if (compact) {
    return (
      <Tooltip title={tooltipTitle}>
        <span
          className={`inline-flex items-center justify-center w-5 h-5 rounded border ${cfg.bgClass} ${cfg.textClass} shrink-0`}
        >
          <Icon size={12} />
        </span>
      </Tooltip>
    );
  }

  return (
    <Tooltip title={!advanced && simpleInfo ? simpleInfo.tooltip : undefined}>
      <Tag
        color={cfg.color}
        className="m-0 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md"
      >
        <Icon size={11} />
        <span>{displayLabel}</span>
      </Tag>
    </Tooltip>
  );
}
