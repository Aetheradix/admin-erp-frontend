import { useNavigate } from 'react-router-dom';
import { Tooltip } from 'antd';
import { Calendar, LogIn, LogOut, Settings, Shield, Sparkles } from 'lucide-react';
import { useAttendanceToggle } from '@/shared/hooks/useAttendanceToggle';
import type { DashboardSummaryData } from '@/types/dashboard';
import { cn } from '@/utils/cn';
import {
  formatCheckInTime,
  formatWelcomeDate,
  getAttendanceChipState,
  getGreeting,
} from '../utils/welcomeBar';
import { AttendanceStatusChip } from './welcome/AttendanceStatusChip';

interface DashboardWelcomeBarProps {
  userName: string;
  userRole: string;
  attendance: DashboardSummaryData['attendance'] | null;
  isLoading: boolean;
}

export function DashboardWelcomeBar({
  userName,
  userRole,
  attendance,
  isLoading,
}: DashboardWelcomeBarProps) {
  const navigate = useNavigate();
  const isCheckedIn = attendance?.todayStatus === 'checked-in';
  const isCheckedOut = attendance?.todayStatus === 'checked-out';
  const { toggle, isSubmitting } = useAttendanceToggle(isCheckedIn);

  const now = new Date();
  const greeting = getGreeting(now.getHours());
  const formattedDate = formatWelcomeDate(now);
  const chipState = getAttendanceChipState(
    isCheckedIn,
    isCheckedOut,
    formatCheckInTime(attendance?.todayRecord?.checkInTime)
  );

  return (
    <div className="erp-card p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="text-[13px] font-medium text-primary flex items-center gap-1.5">
            <Sparkles size={13} />
            StartupOS
          </span>
          <span className="text-muted text-sm">·</span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[8px] bg-surface-hover text-xs font-medium text-muted border border-border-subtle">
            <Shield size={12} className="text-primary" />
            {userRole}
          </span>
          <span className="text-muted text-sm">·</span>
          <span className="text-[13px] text-muted flex items-center gap-1.5">
            <Calendar size={13} className="text-muted" />
            {formattedDate}
          </span>
        </div>

        <h1 className="text-[clamp(1.25rem,1.1rem+0.6vw,1.625rem)] font-semibold text-foreground tracking-tight m-0 leading-snug">
          {greeting}, {userName || 'Team Member'}
        </h1>
        <p className="text-sm text-muted mt-1 mb-0 leading-relaxed">
          Here is your organization pulse, daily presence, and operational timeline.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        <AttendanceStatusChip state={chipState} />

        <button
          type="button"
          onClick={toggle}
          disabled={isLoading || isSubmitting}
          className={cn(
            'flex items-center gap-2 h-10 px-4 rounded-[10px] text-[13.5px] font-semibold transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
            isCheckedIn
              ? 'bg-surface-hover hover:bg-border text-foreground border border-border-strong'
              : 'bg-primary hover:bg-primary-hover text-primary-foreground'
          )}>
          {isCheckedIn ? <LogOut size={14} /> : <LogIn size={14} />}
          <span>{isSubmitting ? 'Saving...' : isCheckedIn ? 'Check Out' : 'Check In'}</span>
        </button>

        <Tooltip title="Account Settings" mouseEnterDelay={0.3}>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="erp-icon-btn border border-border-subtle bg-surface-elevated"
            aria-label="Account Settings">
            <Settings size={15} />
          </button>
        </Tooltip>
      </div>
    </div>
  );
}
