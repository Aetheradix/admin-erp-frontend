import type { ColumnsType } from 'antd/es/table';
import { Dropdown } from 'antd';
import { AlertCircle, CheckCircle, Clock, MoreVertical } from 'lucide-react';
import type React from 'react';
import type { Invoice, InvoiceStatus } from '../types';
import { compareInvoicesChronologically } from '../form';
import { computeInvoiceTotals } from '../payloads';
import { buildActionMenu, buildStatusMenu } from './invoiceColumnMenus';

const statusIcons: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  Paid: {
    icon: CheckCircle,
    color: 'text-emerald-700',
    bg: 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100',
  },
  Pending: {
    icon: Clock,
    color: 'text-amber-700',
    bg: 'bg-amber-50 border-amber-200 hover:bg-amber-100',
  },
  Overdue: {
    icon: AlertCircle,
    color: 'text-rose-700',
    bg: 'bg-rose-50 border-rose-200 hover:bg-rose-100',
  },
};

interface GetInvoiceColumnsProps {
  onDownloadPdf: (invoice: Invoice) => void;
  onViewInvoice: (invoice: Invoice) => void;
  onEditInvoice?: (invoice: Invoice) => void;
  onStatusChange?: (invoice: Invoice, newStatus: InvoiceStatus) => void;
  onDeleteInvoice: (invoice: Invoice) => void;
}

export function getInvoiceColumns({
  onDownloadPdf,
  onViewInvoice,
  onEditInvoice,
  onStatusChange,
  onDeleteInvoice,
}: GetInvoiceColumnsProps): ColumnsType<Invoice> {
  return [
    {
      title: 'Invoice ID',
      dataIndex: 'id',
      key: 'id',
      sorter: (a, b) =>
        String(a.id || '').localeCompare(String(b.id || ''), undefined, {
          numeric: true,
          sensitivity: 'base',
        }),
      render: (text) => (
        <span className="font-mono text-xs font-bold text-foreground bg-surface-subtle border border-border-subtle px-2.5 py-1 rounded-lg">
          {text}
        </span>
      ),
    },
    {
      title: 'Client',
      dataIndex: 'client',
      key: 'client',
      render: (text) => <span className="text-foreground font-semibold text-xs">{text}</span>,
    },
    {
      title: 'SAC',
      key: 'sac',
      render: (_, record) => {
        const items = Array.isArray(record.data?.items) ? record.data.items : [];
        const sacCodes = Array.from(
          new Set(
            items
              .map((it) => (it?.sac !== undefined && it?.sac !== null ? String(it.sac).trim() : '998313'))
              .filter(Boolean)
          )
        );
        return (
          <span className="font-mono text-xs font-semibold text-foreground bg-surface-subtle border border-border-subtle px-2 py-0.5 rounded">
            {sacCodes.length > 0 ? sacCodes.join(', ') : '998313'}
          </span>
        );
      },
    },
    {
      title: 'CGST',
      key: 'cgst',
      render: (_, record) => {
        const items = Array.isArray(record.data?.items) ? record.data.items : [];
        const hasItems = items.length > 0;
        const cgstRate = Number(record.data?.cgstRate ?? Number(record.data?.gstRate ?? 18) / 2);
        const sgstRate = Number(record.data?.sgstRate ?? Number(record.data?.gstRate ?? 18) - cgstRate);
        const gstRate = cgstRate + sgstRate;
        const cgstAmount = hasItems
          ? computeInvoiceTotals(items, gstRate, cgstRate, sgstRate).cgstAmount
          : Math.round(
              ((Number(record.amount || 0) / (1 + gstRate / 100)) * (cgstRate / 100)) * 100
            ) / 100;
        return (
          <div className="flex flex-col">
            <span className="font-mono font-semibold text-xs text-foreground">
              ₹{cgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-[10px] text-muted-foreground">{cgstRate}%</span>
          </div>
        );
      },
    },
    {
      title: 'SGST',
      key: 'sgst',
      render: (_, record) => {
        const items = Array.isArray(record.data?.items) ? record.data.items : [];
        const hasItems = items.length > 0;
        const cgstRate = Number(record.data?.cgstRate ?? Number(record.data?.gstRate ?? 18) / 2);
        const sgstRate = Number(record.data?.sgstRate ?? Number(record.data?.gstRate ?? 18) - cgstRate);
        const gstRate = cgstRate + sgstRate;
        const sgstAmount = hasItems
          ? computeInvoiceTotals(items, gstRate, cgstRate, sgstRate).sgstAmount
          : Math.round(
              ((Number(record.amount || 0) / (1 + gstRate / 100)) * (sgstRate / 100)) * 100
            ) / 100;
        return (
          <div className="flex flex-col">
            <span className="font-mono font-semibold text-xs text-foreground">
              ₹{sgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-[10px] text-muted-foreground">{sgstRate}%</span>
          </div>
        );
      },
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount) => (
        <span className="font-black font-mono text-sm text-foreground">
          ₹{Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: InvoiceStatus, record) => {
        const State = statusIcons[status] || statusIcons.Pending;

        return (
          <Dropdown
            menu={buildStatusMenu(record, { currentStatus: status, onStatusChange })}
            trigger={['click']}
            placement="bottomLeft">
            <button
              type="button"
              title="Click to update payment status"
              className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border transition-all cursor-pointer ${State.color} ${State.bg}`}>
              <State.icon size={13} />
              <span>{status}</span>
            </button>
          </Dropdown>
        );
      },
    },
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      sorter: (a, b) => compareInvoicesChronologically(b, a),
      render: (text) => <span className="text-muted-foreground text-xs font-medium">{text}</span>,
    },
    {
      title: '',
      key: 'actions',
      width: 60,
      render: (_, record) => (
        <Dropdown
          menu={buildActionMenu(record, {
            onDownloadPdf,
            onViewInvoice,
            onDeleteInvoice,
            onEditInvoice,
            onStatusChange,
          })}
          trigger={['click']}
          placement="bottomRight">
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-surface-subtle text-muted-foreground hover:text-foreground cursor-pointer transition-colors">
            <MoreVertical size={16} />
          </button>
        </Dropdown>
      ),
    },
  ];
}
