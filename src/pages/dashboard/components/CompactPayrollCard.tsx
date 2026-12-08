import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, FileCheck2, ArrowUpRight, CreditCard } from 'lucide-react';
import type { DashboardPayroll } from '@/types/dashboard';

interface CompactPayrollCardProps {
  payroll: DashboardPayroll | null;
  isLoading: boolean;
}

export const CompactPayrollCard: React.FC<CompactPayrollCardProps> = ({ payroll, isLoading }) => {
  const navigate = useNavigate();

  if (isLoading && !payroll) {
    return (
      <div className="erp-card p-4 sm:p-5 animate-pulse">
        <div className="h-4 w-32 bg-surface-hover rounded mb-3" />
        <div className="h-20 bg-surface-hover rounded" />
      </div>
    );
  }

  const nextSalarySchedule = payroll?.nextSalarySchedule;
  const currentMonthPayslip = payroll?.currentMonthPayslip;
  const lastPayroll = payroll?.lastPayroll;

  return (
    <div className="erp-card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="text-[13px] font-medium text-muted flex items-center gap-1.5">
            <CreditCard size={13} className="text-muted" /> Compensation
          </span>
          <h3 className="text-[15px] font-semibold text-foreground m-0 mt-0.5">
            Payroll &amp; Payslips
          </h3>
        </div>

        <button
          type="button"
          onClick={() => navigate('/finance/my-payslip')}
          className="flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[13px] font-medium text-muted hover:text-foreground hover:bg-surface-hover transition-colors duration-150 cursor-pointer"
          title="View Payslips">
          <span>My Payslips</span>
          <ArrowUpRight size={13} />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Next Salary */}
        <button
          type="button"
          onClick={() => navigate('/finance/payroll')}
          className="p-3.5 rounded-[10px] bg-background hover:bg-surface-hover border border-border-subtle hover:border-border-strong transition-colors duration-150 cursor-pointer text-left">
          <div className="flex items-center justify-between mb-1.5 gap-2">
            <span className="text-xs font-medium text-muted flex items-center gap-1.5">
              <CalendarDays size={12} className="text-muted" /> Cycle
            </span>
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-[6px] ${
                nextSalarySchedule?.status === 'Paid'
                  ? 'bg-primary-soft text-primary'
                  : 'bg-surface-elevated border border-border-subtle text-muted'
              }`}>
              {nextSalarySchedule?.status || 'Scheduled'}
            </span>
          </div>

          <div className="text-[15px] font-semibold text-foreground">
            {nextSalarySchedule?.expectedDate
              ? new Date(nextSalarySchedule.expectedDate).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })
              : 'End of Month'}
          </div>

          <p className="text-[13px] text-muted mt-0.5 mb-0 truncate">
            {nextSalarySchedule?.daysRemaining !== undefined
              ? `in ${nextSalarySchedule.daysRemaining} days`
              : 'Next cycle'}
          </p>
        </button>

        {/* Current Payslip */}
        <button
          type="button"
          onClick={() => navigate('/finance/my-payslip')}
          className="p-3.5 rounded-[10px] bg-background hover:bg-surface-hover border border-border-subtle hover:border-border-strong transition-colors duration-150 cursor-pointer text-left">
          <div className="flex items-center justify-between mb-1.5 gap-2">
            <span className="text-xs font-medium text-muted flex items-center gap-1.5">
              <FileCheck2 size={12} className="text-muted" /> Payslip
            </span>
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-[6px] ${
                currentMonthPayslip?.available
                  ? 'bg-primary-soft text-primary'
                  : 'bg-surface-elevated border border-border-subtle text-muted'
              }`}>
              {currentMonthPayslip?.available ? 'Available' : 'Pending'}
            </span>
          </div>

          <div className="text-[15px] font-semibold text-foreground">
            {currentMonthPayslip?.available ? 'Ready' : 'In Cycle'}
          </div>

          <p className="text-[13px] text-muted mt-0.5 mb-0 truncate">
            {lastPayroll?.paySlipNo ? `#${lastPayroll.paySlipNo}` : 'Download PDF'}
          </p>
        </button>
      </div>
    </div>
  );
};
