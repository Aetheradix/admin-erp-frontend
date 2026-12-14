export const PROJECT_PRIORITY_OPTIONS = [
  { value: 'Low', label: 'Low' },
  { value: 'Medium', label: 'Medium' },
  { value: 'High', label: 'High' },
  { value: 'Critical', label: 'Critical' },
];

export const PROJECT_TYPE_OPTIONS = [
  { value: 'Software', label: 'Software / Product' },
  { value: 'Client Delivery', label: 'Client Delivery' },
  { value: 'Marketing', label: 'Marketing & Growth' },
  { value: 'Operations', label: 'Operations' },
  { value: 'Design', label: 'Design & UX' },
  { value: 'Internal', label: 'Internal Initiative' },
];

export const PROJECT_LIST_STAT_COLORS = {
  all: '#6366f1',
  overdue: '#ef4444',
} as const;
