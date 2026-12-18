import {
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Loader2,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ProfileCompletionData } from '@/services/employeeProfileService';
import type { SensitiveFieldKey } from '../types';

interface IdentityVerificationSectionProps {
  identity?: ProfileCompletionData['identity'] | null;
  visibleFields: Record<SensitiveFieldKey, boolean>;
  isLoadingField: Record<string, boolean>;
  toggleSensitiveField: (fieldKey: SensitiveFieldKey) => Promise<void>;
  getSensitiveDisplay: (
    fieldKey: SensitiveFieldKey,
    storedValue?: string,
    vaultValue?: string
  ) => string;
  vaultIdentity?: Record<string, string | undefined>;
}

export function IdentityVerificationSection({
  identity,
  visibleFields,
  isLoadingField,
  toggleSensitiveField,
  getSensitiveDisplay,
  vaultIdentity,
}: IdentityVerificationSectionProps) {
  return (
    <div className="bg-surface-subtle/50 p-6 sm:p-8 rounded-3xl border border-border-subtle flex flex-col gap-6 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Shield size={16} />
          </div>
          <div>
            <h3 className="text-sm font-black text-foreground uppercase tracking-wider">
              Identity & KYC Verification
            </h3>
            <p className="text-[11px] text-muted">
              Statutory identification records submitted for background verification
            </p>
          </div>
        </div>
        {identity ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-success/10 text-success border border-success/20">
            <ShieldCheck size={11} /> Documents Submitted
          </span>
        ) : (
          <Link
            to="/profile-completion"
            className="text-xs font-bold text-primary hover:underline flex items-center gap-1">
            <span>Upload ID Proofs</span>
            <ChevronRight size={12} />
          </Link>
        )}
      </div>

      {identity ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
          {/* PAN */}
          <div className="flex flex-col gap-1 p-4 rounded-2xl bg-white border border-border-subtle shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider flex items-center gap-1">
                <FileText size={12} /> PAN Card
              </span>
              {identity.panNumber && (
                <button
                  type="button"
                  onClick={() => toggleSensitiveField('panNumber')}
                  title={visibleFields.panNumber ? 'Hide Details' : 'Show Details'}
                  aria-label={visibleFields.panNumber ? 'Hide Details' : 'Show Details'}
                  disabled={isLoadingField.panNumber}
                  className="text-muted hover:text-foreground hover:bg-surface-subtle px-1.5 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer transition-all duration-150 group">
                  {isLoadingField.panNumber ? (
                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                  ) : visibleFields.panNumber ? (
                    <EyeOff
                      size={11}
                      className="text-primary group-hover:scale-110 transition-transform"
                    />
                  ) : (
                    <Eye
                      size={11}
                      className="text-muted group-hover:text-foreground group-hover:scale-110 transition-transform"
                    />
                  )}
                  <span>{visibleFields.panNumber ? 'Hide' : 'Reveal'}</span>
                </button>
              )}
            </div>
            <span className="text-sm font-mono font-black text-foreground tracking-wider">
              {getSensitiveDisplay('panNumber', identity.panNumber, vaultIdentity?.panNumber)}
            </span>
            <span className="text-[10px] text-success font-semibold flex items-center gap-1 mt-0.5">
              <CheckCircle2 size={10} /> Tax Identification Active
            </span>
          </div>

          {/* Aadhaar */}
          <div className="flex flex-col gap-1 p-4 rounded-2xl bg-white border border-border-subtle shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider flex items-center gap-1">
                <Shield size={12} /> Aadhaar Number
              </span>
              {identity.aadhaarNumber && (
                <button
                  type="button"
                  onClick={() => toggleSensitiveField('aadhaarNumber')}
                  title={visibleFields.aadhaarNumber ? 'Hide Details' : 'Show Details'}
                  aria-label={visibleFields.aadhaarNumber ? 'Hide Details' : 'Show Details'}
                  disabled={isLoadingField.aadhaarNumber}
                  className="text-muted hover:text-foreground hover:bg-surface-subtle px-1.5 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer transition-all duration-150 group">
                  {isLoadingField.aadhaarNumber ? (
                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                  ) : visibleFields.aadhaarNumber ? (
                    <EyeOff
                      size={11}
                      className="text-primary group-hover:scale-110 transition-transform"
                    />
                  ) : (
                    <Eye
                      size={11}
                      className="text-muted group-hover:text-foreground group-hover:scale-110 transition-transform"
                    />
                  )}
                  <span>{visibleFields.aadhaarNumber ? 'Hide' : 'Reveal'}</span>
                </button>
              )}
            </div>
            <span className="text-sm font-mono font-bold text-foreground tracking-wider">
              {getSensitiveDisplay(
                'aadhaarNumber',
                identity.aadhaarNumber,
                vaultIdentity?.aadhaarNumber
              )}
            </span>
            <span className="text-[10px] text-muted">Government Verified ID</span>
          </div>

          {/* Passport / DL */}
          <div className="flex flex-col gap-1 p-4 rounded-2xl bg-white border border-border-subtle shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider flex items-center gap-1">
                <Globe size={12} /> Passport / DL
              </span>
              {(identity.passportNumber || identity.drivingLicense) && (
                <button
                  type="button"
                  onClick={() => toggleSensitiveField('passportNumber')}
                  title={visibleFields.passportNumber ? 'Hide Details' : 'Show Details'}
                  aria-label={visibleFields.passportNumber ? 'Hide Details' : 'Show Details'}
                  disabled={isLoadingField.passportNumber}
                  className="text-muted hover:text-foreground hover:bg-surface-subtle px-1.5 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer transition-all duration-150 group">
                  {isLoadingField.passportNumber ? (
                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                  ) : visibleFields.passportNumber ? (
                    <EyeOff
                      size={11}
                      className="text-primary group-hover:scale-110 transition-transform"
                    />
                  ) : (
                    <Eye
                      size={11}
                      className="text-muted group-hover:text-foreground group-hover:scale-110 transition-transform"
                    />
                  )}
                  <span>{visibleFields.passportNumber ? 'Hide' : 'Reveal'}</span>
                </button>
              )}
            </div>
            <span className="text-sm font-mono font-bold text-foreground">
              {getSensitiveDisplay(
                'passportNumber',
                identity.passportNumber || identity.drivingLicense,
                vaultIdentity?.passportNumber || vaultIdentity?.drivingLicense
              )}
            </span>
            <span className="text-[10px] text-muted">Travel & Driving Document</span>
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-surface-elevated border border-dashed border-border-subtle text-center">
          <Shield size={28} className="mx-auto text-muted/60 mb-2" />
          <p className="text-xs font-bold text-foreground">Identity records pending submission</p>
          <p className="text-[11px] text-muted mt-0.5">
            Submit your PAN Card and Aadhaar card details to verify your identity.
          </p>
          <Link
            to="/profile-completion"
            className="inline-flex items-center gap-1.5 px-4 py-2 mt-3 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all shadow-xs">
            <span>Submit Identity Proofs</span>
            <ChevronRight size={13} />
          </Link>
        </div>
      )}
    </div>
  );
}
