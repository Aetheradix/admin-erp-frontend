import type {
  BackendInvoiceRecord,
  Invoice,
  InvoiceForm,
  InvoiceItem,
  InvoiceStatus,
  InvoiceTotals,
} from './types';

const roundCurrency = (val: number): number => Math.round((Number(val) || 0) * 100) / 100;

export function resolveSplitGstRates(
  gstRate: number,
  cgstRate?: number,
  sgstRate?: number
): { cgstRate: number; sgstRate: number; gstRate: number } {
  const hasExplicitCgst = cgstRate !== undefined && cgstRate !== null && !Number.isNaN(Number(cgstRate));
  const hasExplicitSgst = sgstRate !== undefined && sgstRate !== null && !Number.isNaN(Number(sgstRate));

  if (hasExplicitCgst || hasExplicitSgst) {
    const safeTotal = Number(gstRate || 0);
    const resolvedCgst = hasExplicitCgst ? Number(cgstRate) : roundCurrency(safeTotal / 2);
    const resolvedSgst = hasExplicitSgst ? Number(sgstRate) : roundCurrency(safeTotal - resolvedCgst);
    return {
      cgstRate: resolvedCgst,
      sgstRate: resolvedSgst,
      gstRate: roundCurrency(resolvedCgst + resolvedSgst),
    };
  }

  const totalGst = Number(gstRate || 0);
  const half = roundCurrency(totalGst / 2);
  return {
    cgstRate: half,
    sgstRate: roundCurrency(totalGst - half),
    gstRate: totalGst,
  };
}

export function computeInvoiceTotals(
  items: InvoiceItem[],
  gstRate: number,
  cgstRateInput?: number,
  sgstRateInput?: number
): InvoiceTotals {
  const subTotal = roundCurrency(
    items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.rate || 0), 0)
  );
  const { cgstRate, sgstRate } = resolveSplitGstRates(gstRate, cgstRateInput, sgstRateInput);
  const cgstAmount = roundCurrency((subTotal * cgstRate) / 100);
  const sgstAmount = roundCurrency((subTotal * sgstRate) / 100);
  const gstAmount = roundCurrency(cgstAmount + sgstAmount);
  return {
    subTotal,
    cgstRate,
    sgstRate,
    cgstAmount,
    sgstAmount,
    gstAmount,
    total: roundCurrency(subTotal + gstAmount),
  };
}

export function buildSavedInvoice(
  form: InvoiceForm,
  editingInvoice: Invoice | null,
  safeItems: InvoiceItem[]
): Invoice {
  const { cgstRate, sgstRate, total } = computeInvoiceTotals(
    safeItems,
    form.gstRate,
    form.cgstRate,
    form.sgstRate
  );
  const status: InvoiceStatus = form.status || (editingInvoice ? editingInvoice.status : 'Pending');

  const invoice: Invoice = {
    id: form.invoiceNumber.trim(),
    client: form.billToName.trim(),
    amount: total,
    status,
    date: form.invoiceDate || new Date().toISOString().slice(0, 10),
    data: {
      ...form,
      cgstRate,
      sgstRate,
      gstRate: roundCurrency(cgstRate + sgstRate),
      status,
      items: safeItems.map((item) => ({
        description: item.description,
        sac: item.sac !== undefined && item.sac !== null ? String(item.sac) : '998313',
        quantity: Number(item.quantity || 1),
        rate: Number(item.rate || 0),
      })),
      invoiceUrl: editingInvoice?.data?.invoiceUrl,
    },
  };

  if (editingInvoice?.backendId) invoice.backendId = editingInvoice.backendId;
  return invoice;
}

/**
 * Backend payload mirrors both snake_case and camelCase keys
 * because different invoice endpoints consume different shapes.
 */
export function buildBackendInvoicePayload(invoice: Invoice, form: InvoiceForm) {
  const safeItems = Array.isArray(invoice.data?.items)
    ? invoice.data.items
    : Array.isArray(form.items)
      ? form.items
      : [];
  const totals = computeInvoiceTotals(safeItems, form.gstRate, form.cgstRate, form.sgstRate);

  return {
    id: invoice.id,
    invoice_number: invoice.id,
    invoiceNumber: invoice.id,
    client: invoice.client,
    bill_to_name: invoice.client,
    billToName: invoice.client,
    bill_to_phone: form.billToPhone,
    billToPhone: form.billToPhone,
    amount: invoice.amount,
    total: invoice.amount,
    subtotal: totals.subTotal,
    tax_amount: totals.gstAmount,
    gst_rate: roundCurrency(totals.cgstRate + totals.sgstRate),
    cgst_rate: totals.cgstRate,
    sgst_rate: totals.sgstRate,
    cgst_amount: totals.cgstAmount,
    sgst_amount: totals.sgstAmount,
    status: invoice.status,
    date: invoice.date,
    invoice_date: invoice.date,
    invoiceDate: invoice.date,
    due_date: form.dueDate,
    dueDate: form.dueDate,
    place_of_supply: form.placeOfSupply,
    placeOfSupply: form.placeOfSupply,
    company_name: form.companyName,
    companyContact: form.companyContact,
    companyAddress: form.companyAddress,
    companyCity: form.companyCity,
    companyState: form.companyState,
    companyCountry: form.companyCountry,
    companyPincode: form.companyPincode,
    companyGSTIN: form.companyGSTIN,
    bill_to_address: form.billToAddress,
    bill_to_city: form.billToCity,
    bill_to_state: form.billToState,
    bill_to_country: form.billToCountry,
    bill_to_pincode: form.billToPincode,
    bill_to_gstin: form.billToGSTIN,
    items: safeItems,
    notes: form.notes,
    data: invoice.data,
  };
}

export function getInvoiceApiId(invoice: Invoice): string | number {
  return invoice.backendId || invoice.id;
}

export function getInvoiceDisplayNumber(invoice: Invoice | BackendInvoiceRecord): string {
  const record = invoice as BackendInvoiceRecord;
  return String(record.invoice_number || record.invoiceNumber || record.id || '');
}
