import { useNavigate } from 'react-router-dom';
import { useAttendanceToggle } from '@/shared/hooks/useAttendanceToggle';
import { buildQuickActions } from '../utils/dashboardActions';

interface CompactQuickActionsProps {
  isCheckedIn: boolean;
}

export function CompactQuickActions({ isCheckedIn }: CompactQuickActionsProps) {
  const navigate = useNavigate();
  const { toggle, isSubmitting } = useAttendanceToggle(isCheckedIn);

  return (
    <div className="erp-card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3 px-0.5">
        <span className="text-[14px] font-semibold text-foreground">
          Quick Workflow Actions
        </span>
        <span className="text-[13px] text-muted">1-Click Shortcuts</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {buildQuickActions(isCheckedIn).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.isAttendance ? toggle : () => navigate(item.to)}
              disabled={item.isAttendance && isSubmitting}
              className="p-3 rounded-[10px] bg-background hover:bg-surface-hover border border-border-subtle hover:border-border-strong transition-colors duration-150 cursor-pointer flex items-center gap-3 text-left group disabled:opacity-50 disabled:cursor-not-allowed">
              <div className="w-9 h-9 rounded-[8px] bg-surface-elevated border border-border-subtle flex items-center justify-center shrink-0 text-muted group-hover:text-foreground transition-colors duration-150">
                <Icon size={16} />
              </div>
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold text-foreground truncate m-0">
                  {item.label}
                </p>
                <p className="text-xs text-muted truncate m-0 mt-0.5">{item.desc}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
