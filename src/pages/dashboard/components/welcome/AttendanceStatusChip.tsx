import { cn } from '@/utils/cn';
import type { AttendanceChipState } from '../../utils/welcomeBar';

export function AttendanceStatusChip({ state }: { state: AttendanceChipState }) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 h-10 px-3.5 rounded-[10px] border text-[13px] font-medium transition-colors duration-150',
        state.className
      )}>
      <span className={cn('w-2 h-2 rounded-full shrink-0', state.dotClassName)} />
      <span>{state.label}</span>
    </div>
  );
}
