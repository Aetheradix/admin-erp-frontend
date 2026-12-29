import { Calendar, ChevronRight, GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ProfileCompletionData } from '@/services/employeeProfileService';

type SectionRecords = NonNullable<ProfileCompletionData['education']>;

interface EducationSectionProps {
  education: SectionRecords;
}

export function EducationSection({ education }: EducationSectionProps) {
  return (
    <div className="bg-surface-subtle/50 p-6 sm:p-8 rounded-3xl border border-border-subtle flex flex-col gap-6 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-info/10 text-info flex items-center justify-center shrink-0">
            <GraduationCap size={16} />
          </div>
          <div>
            <h3 className="text-sm font-black text-foreground uppercase tracking-wider">
              Educational Qualifications
            </h3>
            <p className="text-[11px] text-muted">
              Academic milestones, degrees, and certified marksheets
            </p>
          </div>
        </div>
        <Link
          to="/profile-completion"
          className="text-xs font-bold text-primary hover:underline flex items-center gap-1">
          <span>{education.length > 0 ? 'Edit Education' : 'Add Degree'}</span>
          <ChevronRight size={12} />
        </Link>
      </div>

      {education.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {education.map((edu, idx) => (
            <div
              key={edu.id || idx}
              className="p-5 rounded-2xl bg-white border border-border-subtle flex items-start gap-4 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-info/10 text-info flex items-center justify-center shrink-0">
                <GraduationCap size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-black text-foreground truncate">{edu.degree}</div>
                <div className="text-xs font-semibold text-muted mt-0.5 truncate">
                  {edu.institution}
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  {edu.field && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-surface-subtle text-foreground border border-border-subtle">
                      {edu.field}
                    </span>
                  )}
                  {(edu.startYear || edu.endYear) && (
                    <span className="text-[10px] font-semibold text-muted flex items-center gap-1">
                      <Calendar size={10} />
                      {edu.startYear || '—'} – {edu.endYear || 'Present'}
                    </span>
                  )}
                  {edu.grade && (
                    <span className="text-[10px] font-bold text-success px-2 py-0.5 rounded-md bg-success/10 border border-success/20">
                      Grade: {edu.grade}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-surface-elevated border border-dashed border-border-subtle text-center">
          <GraduationCap size={28} className="mx-auto text-muted/60 mb-2" />
          <p className="text-xs font-bold text-foreground">No academic records added yet</p>
          <p className="text-[11px] text-muted mt-0.5">
            Add your highest degree, university, and year of graduation.
          </p>
          <Link
            to="/profile-completion"
            className="inline-flex items-center gap-1.5 px-4 py-2 mt-3 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all shadow-xs">
            <span>Add Education Records</span>
            <ChevronRight size={13} />
          </Link>
        </div>
      )}
    </div>
  );
}
