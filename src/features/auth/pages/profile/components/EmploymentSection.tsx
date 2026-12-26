import { ChevronRight, Briefcase, Building } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ProfileCompletionData } from '@/services/employeeProfileService';

type SectionRecords = NonNullable<ProfileCompletionData['employment']>;

interface EmploymentSectionProps {
  employment: SectionRecords;
}

export function EmploymentSection({ employment }: EmploymentSectionProps) {
  return (
    <div className="bg-surface-subtle/50 p-6 sm:p-8 rounded-3xl border border-border-subtle flex flex-col gap-6 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-warning/10 text-warning flex items-center justify-center shrink-0">
            <Briefcase size={16} />
          </div>
          <div>
            <h3 className="text-sm font-black text-foreground uppercase tracking-wider">
              Previous Employment History
            </h3>
            <p className="text-[11px] text-muted">
              Verified work experience, designations, and professional track record
            </p>
          </div>
        </div>
        <Link
          to="/profile-completion"
          className="text-xs font-bold text-primary hover:underline flex items-center gap-1">
          <span>{employment.length > 0 ? 'Edit History' : 'Add Experience'}</span>
          <ChevronRight size={12} />
        </Link>
      </div>

      {employment.length > 0 ? (
        <div className="space-y-3 pt-1">
          {employment.map((emp, idx) => (
            <div
              key={emp.id || idx}
              className="p-5 rounded-2xl bg-white border border-border-subtle flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="flex items-start gap-4 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-warning/10 text-warning flex items-center justify-center shrink-0">
                  <Briefcase size={18} />
                </div>
                <div>
                  <div className="text-sm font-black text-foreground">{emp.designation}</div>
                  <div className="text-xs font-bold text-muted flex items-center gap-2 mt-0.5">
                    <Building size={12} />
                    <span>{emp.employer}</span>
                    {emp.isCurrent && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-success/10 text-success border border-success/20">
                        Current Role
                      </span>
                    )}
                  </div>
                  {emp.responsibilities && (
                    <p className="text-xs text-muted/90 mt-2 line-clamp-2 max-w-xl">
                      {emp.responsibilities}
                    </p>
                  )}
                </div>
              </div>

              <div className="text-xs text-muted font-semibold shrink-0 md:text-right">
                <div>
                  {emp.startDate || '—'} – {emp.isCurrent ? 'Present' : emp.endDate || '—'}
                </div>
                {emp.salary && (
                  <div className="text-[11px] font-mono text-foreground font-bold mt-1">
                    Compensation: {emp.salary}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-surface-elevated border border-dashed border-border-subtle text-center">
          <Briefcase size={28} className="mx-auto text-muted/60 mb-2" />
          <p className="text-xs font-bold text-foreground">No prior work experience listed</p>
          <p className="text-[11px] text-muted mt-0.5">
            Add your past company experiences, designations, and relieving details.
          </p>
          <Link
            to="/profile-completion"
            className="inline-flex items-center gap-1.5 px-4 py-2 mt-3 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all shadow-xs">
            <span>Add Prior Work Experience</span>
            <ChevronRight size={13} />
          </Link>
        </div>
      )}
    </div>
  );
}
