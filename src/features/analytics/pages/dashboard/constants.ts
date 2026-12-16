export const PRESET_COLORS = [
  '#e8583a',
  '#3B82F6',
  '#6366F1',
  '#9747ff',
  '#34d399',
  '#fb7185',
  '#06B6D4',
];

export const DASHBOARD_CARD_CLASS =
  'bg-white rounded-[12px] p-4 border border-border-subtle shadow-2xs hover:border-border transition-all duration-200';

export const DASHBOARD_CARD_SKELETON_CLASS =
  'bg-white rounded-[12px] p-4 border border-border-subtle shadow-2xs animate-pulse';

export const KPI_GRID_CLASS = 'grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5';
export const KPI_COUNT = 7;

export const HEATMAP_STATUS_COLORS: Record<string, string> = {
  present: 'bg-emerald-600 hover:bg-emerald-700',
  late: 'bg-amber-400 hover:bg-amber-500 ring-1 ring-amber-700/40',
  wfh: 'bg-blue-600 hover:bg-blue-700',
  leave: 'bg-violet-600 hover:bg-violet-700',
  holiday: 'bg-cyan-600 hover:bg-cyan-700',
  incomplete: 'bg-rose-500 hover:bg-rose-600 ring-1 ring-rose-800/40',
  weekend: 'bg-zinc-300 hover:bg-zinc-400',
  absent: 'bg-red-300 hover:bg-red-400 ring-1 ring-red-700/30',
  future: 'bg-zinc-100/70 border border-dashed border-zinc-300',
};

export const HEATMAP_LEGEND = [
  { label: 'Present', className: 'bg-emerald-500' },
  { label: 'WFH', className: 'bg-blue-600' },
  { label: 'Late', className: 'bg-amber-400' },
  { label: 'Holiday', className: 'bg-cyan-600' },
  { label: 'Leave', className: 'bg-violet-600' },
  { label: 'Absent', className: 'bg-red-300' },
  { label: 'Weekend', className: 'bg-zinc-300' },
];

export const HEATMAP_WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const HEATMAP_COLUMN_WIDTH_PX = 17;
export const HEATMAP_MONTHS_BACK_DEFAULT = 4;
export const HEATMAP_MONTHS_BACK_MIN = 2;
export const HEATMAP_MONTHS_BACK_MAX = 6;

export const HOLIDAY_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
export const HOLIDAY_WEEKDAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
export const HOLIDAY_UPCOMING_LIMIT = 3;

export const WORK_DELIVERY_LIST_CLASS =
  'flex flex-col gap-2 overflow-y-auto no-scrollbar max-h-[300px] flex-1';
export const WORK_DELIVERY_ROW_CLASS =
  'p-2.5 rounded-xl bg-surface-subtle/50 hover:bg-surface-elevated border border-border-subtle/60 transition-all flex items-center justify-between gap-3';
export const WORK_DELIVERY_EMPTY_CLASS =
  'flex-1 flex flex-col items-center justify-center py-8 text-center bg-surface-subtle/30 rounded-xl border border-dashed border-border-subtle/80';
export const WORK_DELIVERY_TAB_LABEL_CLASS = 'flex items-center gap-1.5 text-xs font-bold';
export const PROJECT_SEARCH_THRESHOLD = 3;
export const ACTIVITY_LEAVE_LIMIT = 2;
export const ACTIVITY_INVENTORY_LIMIT = 3;
export const COMPLETED_TASK_STATUS = 'Completed';
