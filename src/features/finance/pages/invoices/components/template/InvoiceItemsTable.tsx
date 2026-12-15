import type { CSSProperties } from 'react';
import type { InvoiceItem, InvoiceTotals } from '../../types';
import { formatInvoiceCurrency } from './utils';

interface InvoiceItemsTableProps {
  items: InvoiceItem[];
  totals: InvoiceTotals;
}

const roundCurrency = (val: number): number => Math.round((Number(val) || 0) * 100) / 100;

const cellBorderStyle: CSSProperties = {
  border: '1.5px solid #374151',
  padding: '10px 8px',
  color: '#111827',
  verticalAlign: 'top',
};

const headerCellStyle: CSSProperties = {
  ...cellBorderStyle,
  backgroundColor: '#F3F4F6',
  borderBottom: '2px solid #111827',
  fontWeight: 700,
  fontSize: '12px',
  textTransform: 'uppercase',
  letterSpacing: '0.03em',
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
        tableLayout: 'fixed',
        borderCollapse: 'collapse',
        border: '2px solid #111827',
        fontSize: '13px',
        color: '#111827',
        backgroundColor: '#FFFFFF',
      }}>
      <colgroup>
        <col />
        <col style={{ width: '74px' }} />
        <col style={{ width: '44px' }} />
        <col style={{ width: '90px' }} />
        <col style={{ width: '84px' }} />
        <col style={{ width: '84px' }} />
        <col style={{ width: '102px' }} />
      </colgroup>
      <thead>
        <tr style={rowBreakStyle}>
          <th style={{ ...headerCellStyle, textAlign: 'left' }}>Description</th>
          <th style={{ ...headerCellStyle, textAlign: 'center' }}>SAC</th>
          <th style={{ ...headerCellStyle, textAlign: 'center' }}>Qty</th>
          <th style={{ ...headerCellStyle, textAlign: 'right' }}>Rate</th>
          <th style={{ ...headerCellStyle, textAlign: 'right' }}>CGST ({totals.cgstRate}%)</th>
          <th style={{ ...headerCellStyle, textAlign: 'right' }}>SGST ({totals.sgstRate}%)</th>
          <th style={{ ...headerCellStyle, textAlign: 'right' }}>Total</th>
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
                  wordBreak: 'break-word',
                  overflowWrap: 'anywhere',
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
              <td style={{ ...cellBorderStyle, textAlign: 'right', whiteSpace: 'nowrap' }}>
                {formatInvoiceCurrency(item.rate)}
              </td>
              <td style={{ ...cellBorderStyle, textAlign: 'right', whiteSpace: 'nowrap' }}>
                {formatInvoiceCurrency(itemCgst)}
              </td>
              <td style={{ ...cellBorderStyle, textAlign: 'right', whiteSpace: 'nowrap' }}>
                {formatInvoiceCurrency(itemSgst)}
              </td>
              <td
                style={{
                  ...cellBorderStyle,
                  textAlign: 'right',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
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
              whiteSpace: 'nowrap',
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
              whiteSpace: 'nowrap',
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
              whiteSpace: 'nowrap',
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
              fontSize: '15px',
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
              fontSize: '15px',
              backgroundColor: '#F3F4F6',
              borderTop: '2px solid #111827',
              whiteSpace: 'nowrap',
            }}>
            {formatInvoiceCurrency(totals.total)}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}
