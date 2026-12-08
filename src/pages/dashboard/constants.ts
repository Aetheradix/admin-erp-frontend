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
  'bg-surface-elevated rounded-[12px] p-4 sm:p-5 border border-border-subtle transition-colors duration-150';

export const DASHBOARD_CARD_SKELETON_CLASS =
  'bg-surface-elevated rounded-[12px] p-4 sm:p-5 border border-border-subtle animate-pulse';

export const KPI_GRID_CLASS = 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7 gap-3';
export const KPI_COUNT = 7;

export const HEATMAP_STATUS_COLORS: Record<string, string> = {
  present: 'bg-emerald-500 hover:bg-emerald-400',
  late: 'bg-amber-400 hover:bg-amber-300',
  wfh: 'bg-indigo-400 hover:bg-indigo-300',
  leave: 'bg-purple-400 hover:bg-purple-300',
  holiday: 'bg-cyan-400 hover:bg-cyan-300',
  incomplete: 'bg-rose-400 hover:bg-rose-300',
  weekend: 'bg-surface-hover hover:bg-border-strong',
  absent: 'bg-red-500/35 hover:bg-red-500/50',
  future: 'bg-background border border-dashed border-border-subtle',
};

export const HEATMAP_LEGEND = [
  { label: 'Present', className: 'bg-emerald-500' },
  { label: 'WFH', className: 'bg-indigo-500' },
  { label: 'Late', className: 'bg-amber-400' },
  { label: 'Holiday', className: 'bg-cyan-500' },
  { label: 'Leave', className: 'bg-purple-500' },
];

export const HEATMAP_WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export const HEATMAP_COLUMN_WIDTH_PX = 15;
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
  'flex flex-col gap-2.5 overflow-y-auto no-scrollbar max-h-[340px] flex-1';
export const WORK_DELIVERY_ROW_CLASS =
  'p-3 sm:p-3.5 rounded-[10px] bg-background hover:bg-surface-hover border border-border-subtle hover:border-border-strong transition-colors duration-150 flex items-center justify-between gap-3';
export const WORK_DELIVERY_EMPTY_CLASS =
  'flex-1 flex flex-col items-center justify-center py-8 px-4 text-center bg-background rounded-[12px] border border-dashed border-border-subtle';
export const WORK_DELIVERY_TAB_LABEL_CLASS = 'flex items-center gap-1.5 text-[13px] font-medium';
export const PROJECT_SEARCH_THRESHOLD = 3;
export const ACTIVITY_LEAVE_LIMIT = 2;
export const ACTIVITY_INVENTORY_LIMIT = 3;
export const COMPLETED_TASK_STATUS = 'Completed';
