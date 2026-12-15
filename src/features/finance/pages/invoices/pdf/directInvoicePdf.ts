import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  FALLBACK_COMPANY_NAME,
  FALLBACK_COMPANY_SHORT_NAME,
  FALLBACK_COMPANY_TAGLINE,
  getCompanyDisplayName,
} from '@/hooks/useCompanyDefaults';
import type { CompanyProfileData } from '@/features/employees';
import type { InvoiceForm } from '../types';
import { computeInvoiceTotals } from '../payloads';

interface AutoTableDocument extends jsPDF {
  lastAutoTable?: { finalY?: number };
}

const roundCurrency = (val: number): number => Math.round((Number(val) || 0) * 100) / 100;

const formatInr = (val: number): string =>
  `Rs. ${Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

/**
 * Direct jsPDF generator:
 * High-performance vector PDF rendering using jsPDF & autoTable.
 * Serves as an instant, infallible fallback if DOM canvas snapshot fails.
 */
export function generateDirectInvoicePdf(
  invoice: InvoiceForm,
  companyProfile?: CompanyProfileData | null
): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 14;
  const colWidth = pageW / 2 - margin - 6;
  const resolvedCompanyName =
    invoice.companyName || getCompanyDisplayName(companyProfile, FALLBACK_COMPANY_NAME);
  const bannerTitle =
    companyProfile?.name?.trim() || invoice.companyName || FALLBACK_COMPANY_SHORT_NAME;
  const bannerTagline = companyProfile?.tagline?.trim() || FALLBACK_COMPANY_TAGLINE;

  doc.setFillColor(17, 24, 39);
  doc.rect(0, 0, pageW, 36, 'F');

  doc.setTextColor(186, 230, 253);
  doc.setFontSize(bannerTitle.length > 22 ? 15 : 22);
  doc.setFont('helvetica', 'bold');
  doc.text(bannerTitle.toUpperCase(), margin, 18);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(209, 213, 219);
  doc.text(bannerTagline, margin, 26);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('TAX INVOICE', pageW - margin, 16, { align: 'right' });

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(186, 230, 253);
  doc.text(`INVOICE: ${invoice.invoiceNumber || 'INV-000'}`, pageW - margin, 24, {
    align: 'right',
  });

  doc.setTextColor(17, 24, 39);

  const y = 46;
  const writeWrappedBlock = (lines: string[], x: number, startY: number): number => {
    let curY = startY;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    for (const rawLine of lines) {
      if (!rawLine) continue;
      const wrapped = doc.splitTextToSize(rawLine, colWidth) as string[];
      for (const seg of wrapped) {
        doc.text(seg, x, curY);
        curY += 4.6;
      }
    }
    return curY;
  };

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('ISSUER DETAILS:', margin, y);
  const compLoc = [invoice.companyCity, invoice.companyState, invoice.companyPincode]
    .filter(Boolean)
    .join(', ');
  const leftEndY = writeWrappedBlock(
    [
      resolvedCompanyName,
      invoice.companyContact ? `Contact: ${invoice.companyContact}` : '',
      invoice.companyAddress || '',
      compLoc,
      invoice.companyCountry || '',
      invoice.companyGSTIN ? `GSTIN: ${invoice.companyGSTIN}` : '',
    ],
    margin,
    y + 6
  );

  const rightX = pageW / 2 + 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('BILL TO:', rightX, y);
  const billLoc = [invoice.billToCity, invoice.billToState, invoice.billToPincode]
    .filter(Boolean)
    .join(', ');
  const rightEndY = writeWrappedBlock(
    [
      invoice.billToName || 'Client Name',
      invoice.billToPhone ? `Phone: ${invoice.billToPhone}` : '',
      invoice.billToAddress || '',
      billLoc,
      invoice.billToCountry || '',
      invoice.billToGSTIN ? `GSTIN: ${invoice.billToGSTIN}` : '',
    ],
    rightX,
    y + 6
  );

  const barY = Math.max(leftEndY, rightEndY) + 4;
  doc.setFillColor(243, 244, 246);
  doc.setDrawColor(55, 65, 81);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, barY, pageW - margin * 2, 14, 2, 2, 'FD');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Invoice Date:', margin + 4, barY + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.invoiceDate || '-', margin + 27, barY + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('Due Date:', margin + 66, barY + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.dueDate || '-', margin + 84, barY + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('Place of Supply:', margin + 122, barY + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.placeOfSupply || 'Madhya Pradesh', margin + 150, barY + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('Status:', margin + 4, barY + 11.5);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.status || 'Pending', margin + 27, barY + 11.5);

  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const {
    subTotal,
    cgstRate,
    sgstRate,
    cgstAmount,
    sgstAmount,
    total: grandTotal,
  } = computeInvoiceTotals(items, Number(invoice.gstRate || 0), invoice.cgstRate, invoice.sgstRate);

  const tableRows = items.map((it) => {
    const qty = Number(it.quantity || 1);
    const rate = Number(it.rate || 0);
    const base = roundCurrency(qty * rate);
    const itemCgst = roundCurrency((base * cgstRate) / 100);
    const itemSgst = roundCurrency((base * sgstRate) / 100);
    const lineTotal = roundCurrency(base + itemCgst + itemSgst);
    const sacCode = it.sac !== undefined && it.sac !== null ? String(it.sac) : '998313';

    return [
      it.description || 'Professional Services',
      sacCode || '-',
      String(qty),
      formatInr(rate),
      formatInr(itemCgst),
      formatInr(itemSgst),
      formatInr(lineTotal),
    ];
  });

  autoTable(doc, {
    startY: barY + 20,
    margin: { left: margin, right: margin, bottom: 20 },
    showHead: 'everyPage',
    showFoot: 'lastPage',
    rowPageBreak: 'avoid',
    head: [
      [
        'Description',
        'SAC',
        'Qty',
        'Rate',
        `CGST (${cgstRate}%)`,
        `SGST (${sgstRate}%)`,
        'Total',
      ],
    ],
    body: tableRows,
    foot: [
      [
        { content: 'Sub Total (Taxable Value)', colSpan: 6, styles: { halign: 'right' } },
        { content: formatInr(subTotal), styles: { halign: 'right' } },
      ],
      [
        { content: `CGST (${cgstRate}%)`, colSpan: 6, styles: { halign: 'right' } },
        { content: formatInr(cgstAmount), styles: { halign: 'right' } },
      ],
      [
        { content: `SGST (${sgstRate}%)`, colSpan: 6, styles: { halign: 'right' } },
        { content: formatInr(sgstAmount), styles: { halign: 'right' } },
      ],
      [
        {
          content: 'Grand Total',
          colSpan: 6,
          styles: { halign: 'right', fillColor: [229, 231, 235], fontSize: 9.5 },
        },
        {
          content: formatInr(grandTotal),
          styles: { halign: 'right', fillColor: [229, 231, 235], fontSize: 9.5 },
        },
      ],
    ],
    theme: 'grid',
    styles: {
      lineWidth: 0.45,
      lineColor: [31, 41, 55],
      textColor: [17, 24, 39],
      fontSize: 7.5,
      cellPadding: 2,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [17, 24, 39],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      lineWidth: 0.45,
      lineColor: [31, 41, 55],
    },
    footStyles: {
      fillColor: [249, 250, 251],
      textColor: [17, 24, 39],
      fontStyle: 'bold',
      fontSize: 8,
      lineWidth: 0.45,
      lineColor: [31, 41, 55],
    },
    columnStyles: {
      0: { cellWidth: 'auto', overflow: 'linebreak' },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 11, halign: 'center' },
      3: { cellWidth: 26, halign: 'right', overflow: 'linebreak' },
      4: { cellWidth: 23, halign: 'right', overflow: 'linebreak' },
      5: { cellWidth: 23, halign: 'right', overflow: 'linebreak' },
      6: { cellWidth: 30, halign: 'right', fontStyle: 'bold', overflow: 'linebreak' },
    },
  });

  const pageH = doc.internal.pageSize.getHeight();
  let footerY = ((doc as AutoTableDocument).lastAutoTable?.finalY || barY + 70) + 12;

  const trimmedNotes = (invoice.notes || '').trim();
  const hasSignatory = Boolean(invoice.showAuthorizedSignatory);
  const notesMaxW = hasSignatory ? pageW - margin * 2 - 68 : pageW - margin * 2;
  const wrappedNotes = trimmedNotes
    ? (doc.splitTextToSize(trimmedNotes, notesMaxW) as string[])
    : [];
  const neededNotesHeight = wrappedNotes.length * 4.5 + 8;
  const neededSignatoryHeight = hasSignatory ? 26 : 0;
  const neededBlockHeight = Math.max(neededNotesHeight, neededSignatoryHeight);

  if ((trimmedNotes || hasSignatory) && footerY + neededBlockHeight > pageH - 16) {
    doc.addPage();
    footerY = 20;
  }

  if (trimmedNotes) {
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(17, 24, 39);
    doc.text('Notes / Payment Terms:', margin, footerY);
    doc.setFont('helvetica', 'normal');
    doc.text(wrappedNotes, margin, footerY + 5);
  }

  if (hasSignatory) {
    const sigWidth = 54;
    const sigRightX = pageW - margin;
    const sigLeftX = sigRightX - sigWidth;
    const sigCenterX = sigLeftX + sigWidth / 2;
    const sigBaseY = Math.max(footerY + 20, footerY + neededNotesHeight);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(55, 65, 81);
    if (resolvedCompanyName) {
      doc.text(`For ${resolvedCompanyName}`, sigCenterX, footerY, {
        align: 'center',
        maxWidth: sigWidth,
      });
    }

    doc.setDrawColor(17, 24, 39);
    doc.setLineWidth(0.4);
    doc.line(sigLeftX, sigBaseY, sigRightX, sigBaseY);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(17, 24, 39);
    doc.text(invoice.authorizedSignatoryName?.trim() || 'Authorised Signatory', sigCenterX, sigBaseY + 4.5, {
      align: 'center',
    });
  }

  const pageCount = doc.getNumberOfPages();
  if (pageCount > 1) {
    for (let p = 1; p <= pageCount; p++) {
      doc.setPage(p);
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text(`Page ${p} of ${pageCount}`, pageW / 2, pageH - 8, { align: 'center' });
    }
  }

  return doc;
}
