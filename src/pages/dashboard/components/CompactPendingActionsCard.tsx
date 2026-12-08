import type { KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Bell } from 'lucide-react';
import type { DashboardCalendarAndLeave } from '@/types/dashboard';
import { cn } from '@/utils/cn';
import { DASHBOARD_CARD_CLASS } from '../constants';
import { buildPendingActions } from '../utils/dashboardActions';
import type { DashboardPendingAction } from '../types';

interface CompactPendingActionsCardProps {
  calendarAndLeave: DashboardCalendarAndLeave | null;
  totalTasks: number;
  completedTasks: number;
}

function PendingActionRow({ action }: { action: DashboardPendingAction }) {
  const navigate = useNavigate();
  const Icon = action.icon;

  const open = () => navigate(action.to);
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={handleKeyDown}
      className="p-3 rounded-[10px] bg-background hover:bg-surface-hover border border-border-subtle hover:border-border-strong transition-colors duration-150 flex items-center justify-between gap-3 cursor-pointer group">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={cn(
            'w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0',
            action.color
          )}>
          <Icon size={15} />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground truncate m-0">
            {action.title}
          </p>
          <p className="text-[13px] text-muted truncate m-0 mt-0.5">{action.subtitle}</p>
        </div>
      </div>

      <span className="text-[13px] font-medium text-primary flex items-center gap-1 shrink-0">
        <span>{action.actionText}</span>
        <ArrowUpRight size={13} />
      </span>
    </div>
  );
}

export function CompactPendingActionsCard({
  calendarAndLeave,
  totalTasks,
  completedTasks,
}: CompactPendingActionsCardProps) {
  const actions = buildPendingActions(
    calendarAndLeave?.pendingLeavesCount || 0,
    totalTasks,
    completedTasks
  );

  return (
    <div className={cn(DASHBOARD_CARD_CLASS, 'h-full flex flex-col justify-between')}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="text-[13px] font-medium text-muted flex items-center gap-1.5">
            <Bell size={13} className="text-primary" /> Attention
          </span>
          <h3 className="text-[15px] font-semibold text-foreground m-0 mt-0.5">
            Pending Actions
          </h3>
        </div>

        <span className="text-xs font-medium px-2.5 py-0.5 rounded-[8px] bg-surface-hover border border-border-subtle text-muted">
          {actions.length} items
        </span>
      </div>

      <div className="flex flex-col gap-2.5">
        {actions.map((action) => (
          <PendingActionRow key={action.id} action={action} />
        ))}
      </div>
    </div>
  );
}
