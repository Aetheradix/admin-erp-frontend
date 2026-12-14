import { Tag, Tooltip } from 'antd';
import { KIND_LABELS } from './IssueTypeBadge.constants';
import { getIssueTypeConfig } from './IssueTypeBadge.utils';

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
