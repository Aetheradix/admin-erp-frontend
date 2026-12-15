import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { useCompanyDefaults } from '@/hooks/useCompanyDefaults';
import type { InvoiceForm } from '../types';
import { generateDirectInvoicePdf } from '../pdf/directInvoicePdf';

const CAPTURE_SCALE = 2;

export function useInvoicePdf() {
  const { profile: companyProfile } = useCompanyDefaults();
  const invoicePdfRef = useRef<HTMLDivElement>(null);
  const [pdfInvoice, setPdfInvoice] = useState<InvoiceForm | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  /** Attempts DOM snapshot first (with multi-page row-aware pagination), falls back to direct jsPDF */
  const createInvoicePdfDocument = async (invoiceData: InvoiceForm): Promise<jsPDF> => {
    setIsGeneratingPdf(true);
    setPdfInvoice(invoiceData);

    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
    if (document.fonts) {
      await document.fonts.ready;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));

    let element = invoicePdfRef.current;
    for (let attempt = 0; attempt < 12 && !element; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 80));
      element = invoicePdfRef.current;
    }

    if (!element) {
      throw new Error('Invoice template DOM element not ready');
    }

    // Collect safe row boundaries relative to the template root so multi-page PDFs never slice mid-row
    const rootRect = element.getBoundingClientRect();
    const breakCandidatesDom = Array.from(
      element.querySelectorAll(
        '[data-invoice-table="true"] tbody tr, [data-invoice-table="true"] tfoot tr, [data-invoice-notes="true"]'
      )
    )
      .map((node) => Math.round(node.getBoundingClientRect().top - rootRect.top))
      .filter((y) => y > 0)
      .sort((a, b) => a - b);

    const canvas = await html2canvas(element, {
      scale: CAPTURE_SCALE,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      scrollX: 0,
      scrollY: 0,
      onclone: (clonedDoc) => {
        clonedDoc.documentElement.removeAttribute('data-theme');
        const hiddenContainer = clonedDoc.getElementById('invoice-pdf-hidden-container');
        if (hiddenContainer) {
          hiddenContainer.style.opacity = '1';
          hiddenContainer.style.position = 'static';
          hiddenContainer.style.visibility = 'visible';
          hiddenContainer.style.zIndex = '1';
        }
        const target = clonedDoc.querySelector('[data-invoice-template="true"]') as HTMLElement;
        if (target) {
          target.style.position = 'static';
          target.style.display = 'block';
          target.style.margin = '0 auto';
          target.style.minHeight = '0px';
          target.style.height = 'auto';
          target.style.opacity = '1';
          target.style.visibility = 'visible';
          target.style.color = '#111827';
          target.style.backgroundColor = '#FFFFFF';
        }
      },
    });

    if (!canvas || canvas.width === 0 || canvas.height === 0) {
      throw new Error('Canvas rendering produced zero-dimension output');
    }

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const pxPerMm = canvas.width / pdfWidth;
    const marginYmm = 6;
    const firstPagePrintableMm = pdfHeight - marginYmm;
    const nextPagePrintableMm = pdfHeight - marginYmm * 2;
    const firstPageSlicePx = Math.floor(firstPagePrintableMm * pxPerMm);
    const maxPageSlicePx = Math.floor(nextPagePrintableMm * pxPerMm);

    const totalScaledHeightMm = canvas.height / pxPerMm;
    if (totalScaledHeightMm <= pdfHeight + 0.5) {
      const imageData = canvas.toDataURL('image/png', 1.0);
      pdf.addImage(imageData, 'PNG', 0, 0, pdfWidth, Math.min(totalScaledHeightMm, pdfHeight));
      return pdf;
    }

    const breakCandidatesCanvas = breakCandidatesDom.map((y) =>
      Math.round(y * CAPTURE_SCALE)
    );

    const sliceCanvas = document.createElement('canvas');
    const sliceCtx = sliceCanvas.getContext('2d');
    if (!sliceCtx) {
      throw new Error('Could not initialize slice canvas context');
    }

    let currentY = 0;
    let pageIndex = 0;

    while (currentY < canvas.height) {
      const pageCapacityPx = pageIndex === 0 ? firstPageSlicePx : maxPageSlicePx;
      const idealEndY = currentY + pageCapacityPx;
      let nextY = Math.min(canvas.height, idealEndY);

      if (idealEndY < canvas.height) {
        const minAcceptY = currentY + Math.floor(pageCapacityPx * 0.35);
        const safeBreak = [...breakCandidatesCanvas]
          .reverse()
          .find((candidate) => candidate > minAcceptY && candidate <= idealEndY);
        if (safeBreak) {
          nextY = safeBreak;
        }
      } else if (canvas.height - nextY <= 4) {
        nextY = canvas.height;
      }

      const sliceHeight = Math.max(1, nextY - currentY);
      sliceCanvas.width = canvas.width;
      sliceCanvas.height = sliceHeight;
      sliceCtx.fillStyle = '#ffffff';
      sliceCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
      sliceCtx.drawImage(
        canvas,
        0,
        currentY,
        canvas.width,
        sliceHeight,
        0,
        0,
        canvas.width,
        sliceHeight
      );

      if (pageIndex > 0) {
        pdf.addPage();
      }
      const sliceHeightMm = sliceHeight / pxPerMm;
      pdf.addImage(
        sliceCanvas.toDataURL('image/png', 1.0),
        'PNG',
        0,
        pageIndex === 0 ? 0 : marginYmm,
        pdfWidth,
        sliceHeightMm
      );

      currentY = nextY;
      pageIndex += 1;
    }

    return pdf;
  };

  const generateInvoicePDF = async (invoiceData: InvoiceForm): Promise<Blob> => {
    try {
      const pdf = await createInvoicePdfDocument(invoiceData);
      return pdf.output('blob');
    } catch (html2canvasErr) {
      console.warn(
        'html2canvas snapshot failed, using direct jsPDF generator fallback:',
        html2canvasErr
      );
      return generateDirectInvoicePdf(invoiceData, companyProfile).output('blob');
    } finally {
      setIsGeneratingPdf(false);
      setPdfInvoice(null);
    }
  };

  const downloadInvoicePDF = async (invoiceData: InvoiceForm, fileName: string): Promise<void> => {
    try {
      const pdf = await createInvoicePdfDocument(invoiceData);
      pdf.save(fileName);
    } catch (html2canvasErr) {
      console.warn(
        'html2canvas snapshot failed, using direct jsPDF download fallback:',
        html2canvasErr
      );
      generateDirectInvoicePdf(invoiceData, companyProfile).save(fileName);
    } finally {
      setIsGeneratingPdf(false);
      setPdfInvoice(null);
    }
  };

  return {
    invoicePdfRef,
    pdfInvoice,
    isGeneratingPdf,
    generateInvoicePDF,
    downloadInvoicePDF,
  };
}
