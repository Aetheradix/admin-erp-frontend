import { ChevronRight, Award } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ProfileCompletionData } from '@/services/employeeProfileService';

type SectionRecords = NonNullable<ProfileCompletionData['certifications']>;

interface CertificationsSectionProps {
  certifications: SectionRecords;
}

export function CertificationsSection({ certifications }: CertificationsSectionProps) {
  return (
    <div className="bg-surface-subtle/50 p-6 sm:p-8 rounded-3xl border border-border-subtle flex flex-col gap-6 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center shrink-0">
            <Award size={16} />
          </div>
          <div>
            <h3 className="text-sm font-black text-foreground uppercase tracking-wider">
              Certifications & Achievements
            </h3>
            <p className="text-[11px] text-muted">
              Recognized credentials, licenses, and verified skill badges
            </p>
          </div>
        </div>
        <Link
          to="/profile-completion"
          className="text-xs font-bold text-primary hover:underline flex items-center gap-1">
          <span>{certifications.length > 0 ? 'Manage Certifications' : 'Add Certificate'}</span>
          <ChevronRight size={12} />
        </Link>
      </div>

      {certifications.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {certifications.map((cert, idx) => (
            <div
              key={cert.id || idx}
              className="p-5 rounded-2xl bg-white border border-border-subtle flex items-start gap-4 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center shrink-0">
                <Award size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-black text-foreground truncate">{cert.title}</div>
                <div className="text-xs font-semibold text-muted mt-0.5 truncate">
                  {cert.issuingOrganization}
                </div>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-[10px] text-muted">
                  {cert.issueDate && <span>Issued: {cert.issueDate}</span>}
                  {cert.credentialId && (
                    <span className="font-mono bg-surface-subtle px-2 py-0.5 rounded border border-border-subtle">
                      ID: {cert.credentialId}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-surface-elevated border border-dashed border-border-subtle text-center">
          <Award size={28} className="mx-auto text-muted/60 mb-2" />
          <p className="text-xs font-bold text-foreground">No certifications uploaded yet</p>
          <p className="text-[11px] text-muted mt-0.5">
            Add professional credentials like AWS, PMP, Google or Cisco certifications.
          </p>
          <Link
            to="/profile-completion"
            className="inline-flex items-center gap-1.5 px-4 py-2 mt-3 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all shadow-xs">
            <span>Add Certification</span>
            <ChevronRight size={13} />
          </Link>
        </div>
      )}
    </div>
  );
}
