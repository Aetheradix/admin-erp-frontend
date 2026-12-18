import type { InvoiceForm } from '../../types';
import { formatInvoiceDate } from './utils';

interface InvoicePartiesProps {
  invoice: InvoiceForm;
}

const wrapTextStyle = {
  wordBreak: 'break-word' as const,
  overflowWrap: 'anywhere' as const,
};

export function InvoiceParties({ invoice }: InvoicePartiesProps) {
  const companyLocation = [invoice.companyState, invoice.companyCountry]
    .filter(Boolean)
    .join(', ');
  const billToLocation = [invoice.billToCity, invoice.billToState]
    .filter(Boolean)
    .join(', ');

  return (
    <>
      <div
        data-invoice-parties="true"
        style={{
          position: 'relative',
          zIndex: 1,
          marginTop: '20px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '24px',
          fontSize: '14px',
          lineHeight: '22px',
          color: '#111827',
        }}>
        <div
          style={{
            minWidth: 0,
            overflow: 'hidden',
            padding: '12px 14px',
            border: '1.5px solid #374151',
            borderRadius: '8px',
            backgroundColor: '#FFFFFF',
            color: '#111827',
            ...wrapTextStyle,
          }}>
          <h3
            style={{
              margin: '0 0 6px 0',
              fontSize: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              fontWeight: 800,
              color: '#374151',
            }}>
            From (Issuer):
          </h3>

          {invoice.companyName && (
            <p style={{ margin: 0, fontWeight: 700, fontSize: '15px', color: '#111827' }}>
              {invoice.companyName}
            </p>
          )}

          {invoice.companyContact && (
            <p style={{ margin: 0, color: '#374151' }}>{invoice.companyContact}</p>
          )}

          {invoice.companyAddress && (
            <p style={{ margin: '2px 0 0 0', color: '#111827' }}>{invoice.companyAddress}</p>
          )}

          {invoice.companyCity && (
            <p style={{ margin: 0, color: '#111827' }}>{invoice.companyCity}</p>
          )}

          {(companyLocation || invoice.companyPincode) && (
            <p style={{ margin: 0, color: '#111827' }}>
              {companyLocation}
              {invoice.companyPincode
                ? `${companyLocation ? ' - ' : ''}${invoice.companyPincode}`
                : ''}
            </p>
          )}

          {invoice.companyGSTIN && (
            <p style={{ margin: '4px 0 0 0', fontWeight: 600, color: '#111827' }}>
              GSTIN: {invoice.companyGSTIN}
            </p>
          )}
        </div>

        <div
          data-invoice-bill-to="true"
          style={{
            minWidth: 0,
            overflow: 'hidden',
            padding: '12px 14px',
            border: '1.5px solid #374151',
            borderRadius: '8px',
            backgroundColor: '#FFFFFF',
            color: '#111827',
            ...wrapTextStyle,
          }}>
          <h3
            style={{
              margin: '0 0 6px 0',
              fontSize: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              fontWeight: 800,
              color: '#374151',
            }}>
            Bill To:
          </h3>

          <p style={{ margin: 0, fontWeight: 700, fontSize: '15px', color: '#111827' }}>
            {invoice.billToName || 'Client / Customer'}
          </p>

          {invoice.billToPhone && (
            <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#374151' }}>
              Phone: {invoice.billToPhone}
            </p>
          )}

          {invoice.billToAddress && (
            <p style={{ margin: '2px 0 0 0', color: '#111827' }}>{invoice.billToAddress}</p>
          )}

          {billToLocation && (
            <p style={{ margin: 0, color: '#111827' }}>{billToLocation}</p>
          )}

          {(invoice.billToCountry || invoice.billToPincode) && (
            <p style={{ margin: 0, color: '#111827' }}>
              {[invoice.billToCountry, invoice.billToPincode].filter(Boolean).join(' - ')}
            </p>
          )}

          {invoice.billToGSTIN && (
            <p style={{ margin: '4px 0 0 0', fontWeight: 600, color: '#111827' }}>
              GSTIN: {invoice.billToGSTIN}
            </p>
          )}
        </div>
      </div>

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          marginTop: '14px',
          display: 'flex',
          justifyContent: 'space-between',
          gap: '16px',
          fontSize: '14px',
          lineHeight: '22px',
          color: '#111827',
          padding: '10px 14px',
          backgroundColor: '#F9FAFB',
          border: '1.5px solid #374151',
          borderRadius: '8px',
          ...wrapTextStyle,
        }}>
        <div>
          <p style={{ margin: 0, color: '#111827' }}>
            Invoice Date:{' '}
            <span style={{ fontWeight: 700 }}>{formatInvoiceDate(invoice.invoiceDate)}</span>
          </p>

          <p style={{ margin: 0, color: '#111827' }}>
            Due Date:{' '}
            <span style={{ fontWeight: 700 }}>{formatInvoiceDate(invoice.dueDate)}</span>
          </p>
        </div>

        <div style={{ textAlign: 'right' }}>
          <p style={{ margin: 0, color: '#374151' }}>Place of Supply:</p>

          <p style={{ margin: 0, fontWeight: 700, color: '#111827' }}>{invoice.placeOfSupply}</p>
        </div>
      </div>
    </>
  );
}
