import { Download, ExternalLink, FileText, Paperclip } from 'lucide-react';
import type { ExpenseRecord } from '../../../api/expenseSlice';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { downloadImageFile, resolveImageUrl } from '@/utils/imageUrl';
import { isPdfAsset } from '@/utils/storageMode';
import { getExpenseParticipants, getExpenseStatusBadge } from '../utils';

interface ExpenseDetailsModalProps {
  expense: ExpenseRecord;
  onClose: () => void;
  onDownloadVoucher: (expense: ExpenseRecord) => void;
}

export function ExpenseDetailsModal({
  expense,
  onClose,
  onDownloadVoucher,
}: ExpenseDetailsModalProps) {
  const participants = getExpenseParticipants(expense);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl space-y-4">
        <div className="flex justify-between items-start border-b pb-3">
          <div>
            <h3 className="text-lg font-bold text-gray-900">{expense.title}</h3>
            <p className="text-xs text-gray-500">{expense.expense_number}</p>
          </div>
          <span
            className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${getExpenseStatusBadge(
              expense.status
            )}`}>
            {expense.status}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-gray-500">Amount</p>
            <p className="font-semibold text-gray-900">
              {formatCurrency(Number(expense.amount || 0))}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Category</p>
            <p className="font-medium text-gray-800">{expense.category}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Employee</p>
            <p className="font-medium text-gray-800">{expense.employee_name || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Vendor</p>
            <p className="font-medium text-gray-800">{expense.vendor_name || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Payment Mode</p>
            <p className="font-medium text-gray-800">{expense.payment_mode || 'N/A'}</p>
          </div>

          {participants.length > 0 && (
            <div className="col-span-2 pt-2 border-t border-gray-100">
              <p className="text-xs text-gray-500 mb-1 font-medium">Involved Team Members</p>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {participants.map((participant, index) => (
                  <span
                    key={participant.id ?? participant.userId ?? index}
                    className="px-2 py-0.5 text-xs bg-blue-50 text-blue-800 rounded border border-blue-200">
                    {participant.participantName}
                  </span>
                ))}
              </div>
            </div>
          )}

          {Array.isArray(expense.receipts) && expense.receipts.length > 0 && (
            <div className="col-span-2 pt-2 border-t border-gray-100 space-y-2">
              <p className="text-xs text-gray-500 font-medium flex items-center gap-1">
                <Paperclip size={12} /> Uploaded Receipts ({expense.receipts.length})
              </p>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {expense.receipts.map((rec) => {
                  const resolved = resolveImageUrl(rec.file_url);
                  const pdf = isPdfAsset(rec.file_url, rec.file_type, rec.file_name);
                  return (
                    <div
                      key={rec.id}
                      className="rounded-lg border border-gray-200 bg-gray-50 p-2 flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-gray-800 truncate">{rec.file_name}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={resolved}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold">
                            <ExternalLink size={12} /> Open
                          </a>
                          <button
                            type="button"
                            onClick={() => downloadImageFile(rec.file_url, rec.file_name)}
                            className="inline-flex items-center gap-1 text-gray-700 hover:text-gray-900 font-semibold cursor-pointer">
                            <Download size={12} />
                          </button>
                        </div>
                      </div>
                      {!pdf && resolved && (
                        <img
                          src={resolved}
                          alt={rec.file_name}
                          className="max-h-40 w-full object-contain rounded bg-white"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-between items-center pt-4 border-t">
          <button
            type="button"
            onClick={() => onDownloadVoucher(expense)}
            className="px-3.5 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors">
            <FileText size={14} /> Download Voucher (PDF)
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md text-sm hover:bg-gray-200">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
