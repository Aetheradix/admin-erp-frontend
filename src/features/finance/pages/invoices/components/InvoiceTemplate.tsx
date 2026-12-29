import { forwardRef } from 'react';
import { useCompanyDefaults } from '@/hooks/useCompanyDefaults';
import type { InvoiceForm, InvoiceTotals } from '../types';
import { computeInvoiceTotals } from '../payloads';
import { InvoiceHeader } from './template/InvoiceHeader';
import { InvoiceParties } from './template/InvoiceParties';
import { InvoiceItemsTable } from './template/InvoiceItemsTable';
import { InvoiceNotesFooter } from './template/InvoiceNotesFooter';

interface InvoiceTemplateProps {
  invoice: InvoiceForm;
}

function getWatermarkCode(companyName: string): string {
  const trimmed = companyName.trim();
  if (!trimmed || /aetheradix/i.test(trimmed)) return 'ARX';
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return words
      .slice(0, 4)
      .map((w) => w[0].toUpperCase())
      .join('');
  }
  return trimmed.slice(0, 4).toUpperCase();
}

const InvoiceTemplate = forwardRef<HTMLDivElement, InvoiceTemplateProps>(({ invoice }, ref) => {
  const { companyName } = useCompanyDefaults();
  const items = Array.isArray(invoice?.items) ? invoice.items : [];
  const totals: InvoiceTotals = computeInvoiceTotals(
    items,
    Number(invoice?.gstRate || 0),
    invoice?.cgstRate,
    invoice?.sgstRate
  );
  const watermarkText = getWatermarkCode(invoice?.companyName || companyName);

  return (
    <div
      style={{
        width: '794px',
        backgroundColor: '#FFFFFF',
        padding: '0',
        margin: '0',
        fontFamily: 'Arial, Helvetica, sans-serif',
      }}>
      <div
        ref={ref}
        data-invoice-template="true"
        style={{
          position: 'relative',
          width: '794px',
          minHeight: '1122px',
          boxSizing: 'border-box',
          overflow: 'visible',
          backgroundColor: '#FFFFFF',
          padding: '32px 36px',
          color: '#111827',
        }}>
        <div
          style={{
            position: 'absolute',
            bottom: '80px',
            left: '50%',
            transform: 'translateX(-50%)',
            fontSize: '180px',
            lineHeight: '1',
            fontWeight: 900,
            color: '#EFF6FF',
            opacity: 0.6,
            pointerEvents: 'none',
            zIndex: 0,
          }}>
          {watermarkText}
        </div>

        <InvoiceHeader invoice={invoice} />
        <InvoiceParties invoice={invoice} />
        <InvoiceItemsTable items={items} totals={totals} />
        <InvoiceNotesFooter
          notes={invoice.notes}
          showAuthorizedSignatory={invoice.showAuthorizedSignatory}
          authorizedSignatoryName={invoice.authorizedSignatoryName}
          companyName={invoice.companyName}
        />
      </div>
    </div>
  );
});

export default InvoiceTemplate;
