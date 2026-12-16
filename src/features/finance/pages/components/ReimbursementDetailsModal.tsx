import { useState } from 'react';
import { Dialog } from '@/shared/components/ui/composed/Dialog';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { downloadImageFile, resolveImageUrl } from '@/utils/imageUrl';
import { isPdfAsset } from '@/utils/storageMode';
import { useGetReimbursementByIdQuery } from '../../api/financeApiSlice';
import { getReimbursementStatusStyles, REIMBURSEMENT_STATUS_ICONS } from '../reimbursements/status';
import type { Reimbursement } from '../reimbursements/types';
import { FALLBACK } from '@/shared/constants/fallbacks';
import {
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Paperclip,
  User,
  XCircle,
} from 'lucide-react';

interface ReimbursementDetailsModalProps {
  visible: boolean;
  request: Reimbursement | null;
  onHide: () => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
}

export function ReimbursementDetailsModal({
  visible,
  request,
  onHide,
  onApprove,
  onReject,
}: ReimbursementDetailsModalProps) {
  const [imgError, setImgError] = useState(false);

  const { data: freshClaim } = useGetReimbursementByIdQuery(request?.id ?? '', {
    skip: !visible || !request?.id,
  });

  const activeClaim = freshClaim ?? request;
  if (!activeClaim) return null;

  const StatusIcon = REIMBURSEMENT_STATUS_ICONS[(activeClaim.status ?? '').toLowerCase()] ?? null;
  const rawReceiptUrl = activeClaim.receiptUrl || '';
  const resolvedReceiptUrl = resolveImageUrl(rawReceiptUrl);
  const receiptIsPdf = isPdfAsset(rawReceiptUrl);

  const handleDownload = () => {
    if (!resolvedReceiptUrl) return;
    const safeTitle = (activeClaim.item || activeClaim.title || 'receipt')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    const ext = receiptIsPdf ? 'pdf' : 'jpg';
    downloadImageFile(rawReceiptUrl, `${safeTitle}-receipt.${ext}`);
  };

  return (
    <Dialog
      visible={visible}
      onHide={() => {
        setImgError(false);
        onHide();
      }}
      header="Reimbursement Claim Details"
      modal
      className="w-full max-w-3xl mx-4"
      contentClassName="p-8"
      headerClassName="px-8 pt-8 pb-4 text-xl font-black tracking-tight border-none"
      pt={{
        root: { className: 'rounded-2xl overflow-hidden border-none shadow-2xl bg-white' },
        mask: { className: 'backdrop-blur-md bg-black/40' },
      }}>
      <div className="flex flex-col gap-6">
        {/* Top Summary Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-border-subtle">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FileText size={22} />
            </div>
            <div>
              <h3 className="text-lg font-black text-foreground">
                {activeClaim.item || activeClaim.title}
              </h3>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="text-[11px] font-black uppercase tracking-widest text-muted">
                  {activeClaim.category}
                </span>
                <span className="text-muted">•</span>
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                  <User size={12} />
                  {activeClaim.employee_name || FALLBACK.UNKNOWN}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <span className="text-2xl font-black text-foreground">
              {formatCurrency(activeClaim.amount, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
            <div
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border',
                getReimbursementStatusStyles(activeClaim.status)
              )}>
              {StatusIcon && <StatusIcon size={12} />}
              <span>{activeClaim.status}</span>
            </div>
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-surface-subtle/60 p-4 rounded-2xl border border-border-subtle">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-muted flex items-center gap-1">
              <Calendar size={11} /> Expense Date
            </p>
            <p className="text-sm font-bold text-foreground mt-0.5">
              {activeClaim.expense_date
                ? new Date(activeClaim.expense_date).toISOString().split('T')[0]
                : activeClaim.date || 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-muted">
              Submitted On
            </p>
            <p className="text-sm font-bold text-foreground mt-0.5">
              {activeClaim.date || 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-muted">Claim ID</p>
            <p className="text-sm font-bold font-mono text-foreground mt-0.5">#{activeClaim.id}</p>
          </div>
        </div>

        {/* Justification */}
        <div>
          <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-2">
            Justification / Notes
          </p>
          <div className="rounded-xl border border-border-subtle bg-surface-subtle/30 p-4 text-sm text-foreground leading-relaxed">
            {activeClaim.description || 'No description provided.'}
          </div>
        </div>

        {/* Uploaded Receipt Viewer */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <p className="text-[11px] font-black uppercase tracking-widest text-muted flex items-center gap-1.5">
              <Paperclip size={13} /> Uploaded Receipt / Evidence
            </p>
            {resolvedReceiptUrl && (
              <div className="flex items-center gap-2">
                <a
                  href={resolvedReceiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-surface-subtle text-foreground hover:bg-slate-200 transition-colors">
                  <ExternalLink size={13} />
                  Open Full View
                </a>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-white hover:opacity-90 transition-opacity cursor-pointer">
                  <Download size={13} />
                  Download
                </button>
              </div>
            )}
          </div>

          {resolvedReceiptUrl ? (
            <div className="rounded-2xl border border-border-subtle bg-slate-50 overflow-hidden">
              {receiptIsPdf ? (
                <iframe
                  title="Reimbursement Receipt PDF"
                  src={resolvedReceiptUrl}
                  className="w-full h-96 border-0 bg-white"
                />
              ) : !imgError ? (
                <a
                  href={resolvedReceiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block p-3 text-center">
                  <img
                    src={resolvedReceiptUrl}
                    alt={`Receipt for ${activeClaim.item || activeClaim.title}`}
                    onError={() => setImgError(true)}
                    className="max-h-96 mx-auto rounded-xl object-contain"
                  />
                </a>
              ) : (
                <div className="p-8 text-center flex flex-col items-center gap-2 text-xs text-muted">
                  <ImageIcon size={24} className="text-slate-400" />
                  <span>Preview unavailable directly — use Open Full View or Download above.</span>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border-subtle bg-surface-subtle/40 py-8 px-4 text-center text-xs text-muted font-medium">
              No receipt file was uploaded with this reimbursement claim.
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-border-subtle">
          {activeClaim.status === 'Pending' && onApprove && onReject && (
            <>
              <button
                type="button"
                onClick={() => {
                  onReject(String(activeClaim.id));
                  onHide();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-red-700 transition-colors cursor-pointer">
                <XCircle size={15} />
                Reject
              </button>
              <button
                type="button"
                onClick={() => {
                  onApprove(String(activeClaim.id));
                  onHide();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-emerald-700 transition-colors cursor-pointer">
                <CheckCircle2 size={15} />
                Approve
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              setImgError(false);
              onHide();
            }}
            className="rounded-xl bg-slate-100 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer">
            Close
          </button>
        </div>
      </div>
    </Dialog>
  );
}

