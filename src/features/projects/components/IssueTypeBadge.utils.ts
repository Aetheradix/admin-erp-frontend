import { ISSUE_TYPE_CONFIG, KIND_LABELS } from './IssueTypeBadge.constants';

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
