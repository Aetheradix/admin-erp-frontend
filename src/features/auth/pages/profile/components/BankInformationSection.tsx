import {
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Eye,
  EyeOff,
  Hash,
  Landmark,
  Loader2,
  User,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ProfileCompletionData } from '@/services/employeeProfileService';

type BankRecord = NonNullable<ProfileCompletionData['bank']>;

interface BankInformationSectionProps {
  bank?: BankRecord | null;
  isVisible: boolean;
  isLoading: boolean;
  onToggleSensitiveField: () => void;
  getSensitiveDisplay: (
    fieldKey: 'accountNumber',
    storedValue?: string,
    vaultValue?: string
  ) => string;
  vaultAccountNumber?: string;
}

export function BankInformationSection({
  bank,
  isVisible,
  isLoading,
  onToggleSensitiveField,
  getSensitiveDisplay,
  vaultAccountNumber,
}: BankInformationSectionProps) {
  return (
    <div className="bg-surface-subtle/50 p-6 sm:p-8 rounded-3xl border border-border-subtle flex flex-col gap-6 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-success/10 text-success flex items-center justify-center shrink-0">
            <CreditCard size={16} />
          </div>
          <div>
            <h3 className="text-sm font-black text-foreground uppercase tracking-wider">
              Banking & Payroll Information
            </h3>
            <p className="text-[11px] text-muted">
              Official bank coordinates for payroll disbursements and reimbursements
            </p>
          </div>
        </div>
        {bank ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-success/10 text-success border border-success/20">
            <CheckCircle2 size={11} /> Verified Account
          </span>
        ) : (
          <Link
            to="/profile-completion"
            className="text-xs font-bold text-primary hover:underline flex items-center gap-1">
            <span>Add Bank Details</span>
            <ChevronRight size={12} />
          </Link>
        )}
      </div>

      {bank ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
          <div className="flex flex-col gap-1 p-4 rounded-2xl bg-white border border-border-subtle shadow-2xs">
            <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider flex items-center gap-1">
              <Landmark size={12} /> Bank Name
            </span>
            <span className="text-sm font-black text-foreground">{bank.bankName}</span>
            <span className="text-[10px] text-muted">{bank.branchName || 'Main Branch'}</span>
          </div>

          <div className="flex flex-col gap-1 p-4 rounded-2xl bg-white border border-border-subtle shadow-2xs">
            <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider flex items-center gap-1">
              <User size={12} /> Account Holder
            </span>
            <span className="text-sm font-bold text-foreground">{bank.accountHolderName}</span>
            <span className="text-[10px] text-muted">{bank.accountType || 'Savings Account'}</span>
          </div>

          <div className="flex flex-col gap-1 p-4 rounded-2xl bg-white border border-border-subtle shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider flex items-center gap-1">
                <Hash size={12} /> Account Number
              </span>
              <button
                type="button"
                onClick={() => onToggleSensitiveField()}
                title={isVisible ? 'Hide Details' : 'Show Details'}
                aria-label={isVisible ? 'Hide Details' : 'Show Details'}
                disabled={isLoading}
                className="text-muted hover:text-foreground hover:bg-surface-subtle px-1.5 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer transition-all duration-150 group">
                {isLoading ? (
                  <Loader2 className="w-2.5 h-2.5 animate-spin" />
                ) : isVisible ? (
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
                <span>{isVisible ? 'Hide' : 'Reveal'}</span>
              </button>
            </div>
            <span className="text-sm font-mono font-bold text-foreground">
              {getSensitiveDisplay('accountNumber', bank.accountNumber, vaultAccountNumber)}
            </span>
            <span className="text-[10px] font-mono font-semibold text-primary">
              IFSC: {bank.ifscCode}
            </span>
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-surface-elevated border border-dashed border-border-subtle text-center">
          <CreditCard size={28} className="mx-auto text-muted/60 mb-2" />
          <p className="text-xs font-bold text-foreground">No banking records submitted yet</p>
          <p className="text-[11px] text-muted mt-0.5">
            Submit your salary account passbook/cancelled cheque in the onboarding completion form.
          </p>
          <Link
            to="/profile-completion"
            className="inline-flex items-center gap-1.5 px-4 py-2 mt-3 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all shadow-xs">
            <span>Provide Bank Details</span>
            <ChevronRight size={13} />
          </Link>
        </div>
      )}
    </div>
  );
}
