import type { CSSProperties } from 'react';
import type { InvoiceItem, InvoiceTotals } from '../../types';
import { formatInvoiceCurrency } from './utils';

interface InvoiceItemsTableProps {
  items: InvoiceItem[];
  totals: InvoiceTotals;
}

const roundCurrency = (val: number): number => Math.round((Number(val) || 0) * 100) / 100;

const wrapSafeTextStyle: CSSProperties = {
  wordBreak: 'break-word',
  overflowWrap: 'anywhere',
  boxSizing: 'border-box',
};

const cellBorderStyle: CSSProperties = {
  ...wrapSafeTextStyle,
  border: '1.5px solid #374151',
  padding: '8px 6px',
  color: '#111827',
  verticalAlign: 'top',
  fontVariantNumeric: 'tabular-nums',
};

const headerCellStyle: CSSProperties = {
  ...cellBorderStyle,
  backgroundColor: '#F3F4F6',
  borderBottom: '2px solid #111827',
  fontWeight: 700,
  fontSize: '11px',
  textTransform: 'uppercase',
  letterSpacing: '0.02em',
  verticalAlign: 'middle',
};

const rowBreakStyle: CSSProperties = {
  breakInside: 'avoid',
  pageBreakInside: 'avoid',
};

export function InvoiceItemsTable({ items, totals }: InvoiceItemsTableProps) {
  return (
    <table
      data-invoice-table="true"
      style={{
        position: 'relative',
        zIndex: 1,
        marginTop: '24px',
        width: '100%',
        maxWidth: '100%',
        tableLayout: 'auto',
        borderCollapse: 'collapse',
        border: '2px solid #111827',
        fontSize: '12px',
        color: '#111827',
        backgroundColor: '#FFFFFF',
        boxSizing: 'border-box',
      }}>
      <thead>
        <tr style={rowBreakStyle}>
          <th style={{ ...headerCellStyle, textAlign: 'left', width: '30%' }}>Description</th>
          <th style={{ ...headerCellStyle, textAlign: 'center', width: '10%' }}>SAC</th>
          <th style={{ ...headerCellStyle, textAlign: 'center', width: '6%' }}>Qty</th>
          <th style={{ ...headerCellStyle, textAlign: 'right', width: '14%' }}>Rate</th>
          <th style={{ ...headerCellStyle, textAlign: 'right', width: '12%' }}>
            CGST ({totals.cgstRate}%)
          </th>
          <th style={{ ...headerCellStyle, textAlign: 'right', width: '12%' }}>
            SGST ({totals.sgstRate}%)
          </th>
          <th style={{ ...headerCellStyle, textAlign: 'right', width: '16%' }}>Total</th>
        </tr>
      </thead>

      <tbody>
        {items.map((item, index) => {
          const baseAmount = roundCurrency(Number(item.quantity || 0) * Number(item.rate || 0));
          const itemCgst = roundCurrency((baseAmount * totals.cgstRate) / 100);
          const itemSgst = roundCurrency((baseAmount * totals.sgstRate) / 100);
          const lineGrandTotal = roundCurrency(baseAmount + itemCgst + itemSgst);
          const sacCode =
            item.sac !== undefined && item.sac !== null ? String(item.sac) : '998313';

          return (
            <tr key={index} style={rowBreakStyle}>
              <td
                style={{
                  ...cellBorderStyle,
                  textAlign: 'left',
                  fontWeight: 500,
                  lineHeight: '1.45',
                  whiteSpace: 'pre-wrap',
                }}>
                {item.description}
              </td>
              <td
                style={{
                  ...cellBorderStyle,
                  textAlign: 'center',
                  fontFamily: 'Courier New, monospace',
                  fontWeight: 600,
                }}>
                {sacCode || '-'}
              </td>
              <td style={{ ...cellBorderStyle, textAlign: 'center' }}>{item.quantity}</td>
              <td style={{ ...cellBorderStyle, textAlign: 'right' }}>
                {formatInvoiceCurrency(item.rate)}
              </td>
              <td style={{ ...cellBorderStyle, textAlign: 'right' }}>
                {formatInvoiceCurrency(itemCgst)}
              </td>
              <td style={{ ...cellBorderStyle, textAlign: 'right' }}>
                {formatInvoiceCurrency(itemSgst)}
              </td>
              <td
                style={{
                  ...cellBorderStyle,
                  textAlign: 'right',
                  fontWeight: 700,
                }}>
                {formatInvoiceCurrency(lineGrandTotal)}
              </td>
            </tr>
          );
        })}

        {items.length === 0 && (
          <tr style={rowBreakStyle}>
            <td
              colSpan={7}
              style={{ ...cellBorderStyle, padding: '24px', textAlign: 'center', color: '#6B7280' }}>
              No invoice items
            </td>
          </tr>
        )}
      </tbody>

      <tfoot>
        <tr style={rowBreakStyle}>
          <td
            colSpan={6}
            style={{
              ...cellBorderStyle,
              textAlign: 'right',
              fontWeight: 600,
              borderTop: '2px solid #111827',
              backgroundColor: '#FAFAFA',
            }}>
            Sub Total (Taxable Value)
          </td>
          <td
            style={{
              ...cellBorderStyle,
              textAlign: 'right',
              fontWeight: 700,
              borderTop: '2px solid #111827',
              backgroundColor: '#FAFAFA',
            }}>
            {formatInvoiceCurrency(totals.subTotal)}
          </td>
        </tr>
        <tr style={rowBreakStyle}>
          <td
            colSpan={6}
            style={{
              ...cellBorderStyle,
              textAlign: 'right',
              fontWeight: 600,
              backgroundColor: '#FAFAFA',
            }}>
            CGST ({totals.cgstRate}%)
          </td>
          <td
            style={{
              ...cellBorderStyle,
              textAlign: 'right',
              fontWeight: 700,
              backgroundColor: '#FAFAFA',
            }}>
            {formatInvoiceCurrency(totals.cgstAmount)}
          </td>
        </tr>
        <tr style={rowBreakStyle}>
          <td
            colSpan={6}
            style={{
              ...cellBorderStyle,
              textAlign: 'right',
              fontWeight: 600,
              backgroundColor: '#FAFAFA',
            }}>
            SGST ({totals.sgstRate}%)
          </td>
          <td
            style={{
              ...cellBorderStyle,
              textAlign: 'right',
              fontWeight: 700,
              backgroundColor: '#FAFAFA',
            }}>
            {formatInvoiceCurrency(totals.sgstAmount)}
          </td>
        </tr>
        <tr style={rowBreakStyle}>
          <td
            colSpan={6}
            style={{
              ...cellBorderStyle,
              textAlign: 'right',
              fontWeight: 800,
              fontSize: '13.5px',
              backgroundColor: '#F3F4F6',
              borderTop: '2px solid #111827',
            }}>
            Grand Total
          </td>
          <td
            style={{
              ...cellBorderStyle,
              textAlign: 'right',
              fontWeight: 800,
              fontSize: '13.5px',
              backgroundColor: '#F3F4F6',
              borderTop: '2px solid #111827',
            }}>
            {formatInvoiceCurrency(totals.total)}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}
