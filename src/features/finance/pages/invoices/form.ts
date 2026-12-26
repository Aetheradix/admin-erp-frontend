import { buildInvoiceCompanyDefaults } from '@/hooks/useCompanyDefaults';
import type { CompanyProfileData } from '@/features/employees';
import {
  DEFAULT_BILL_TO_PROFILE,
  DEFAULT_GST_RATE,
  DEFAULT_ITEM_DESCRIPTION,
  DEFAULT_PAYMENT_TERMS,
  DEFAULT_PLACE_OF_SUPPLY,
  DEFAULT_SAC_CODE,
} from './constants';
import type {
  BackendInvoiceRecord,
  Invoice,
  InvoiceData,
  InvoiceForm,
  InvoiceItem,
  InvoiceStatus,
} from './types';
import {
  generateNextInvoiceNumberFromList,
  parseInvoiceNumberSequence,
} from './invoiceNumber';

type AnyRecord = Record<string, unknown>;

const asRecord = (value: unknown): AnyRecord =>
  value !== null && typeof value === 'object' ? (value as AnyRecord) : {};

const firstTruthy = (...values: unknown[]): unknown => values.find((value) => Boolean(value));

const firstDefined = (...values: unknown[]): unknown =>
  values.find((value) => value !== undefined && value !== null);

const toText = (fallback: string, ...values: unknown[]): string =>
  String(firstTruthy(...values) ?? fallback);

const toEditableText = (fallback: string, ...values: unknown[]): string =>
  String(firstDefined(...values) ?? fallback);

const todayIso = (): string => new Date().toISOString().slice(0, 10);

/**
 * Intelligent invoice number generator:
 * Scans all existing invoices across all months, parses INV<YY><MM><A-ZZZ><001-099>,
 * and increments continuously up to ZZZ099.
 */
export function generateNextInvoiceNumber(
  existingInvoices: Invoice[],
  targetDate?: string
): string {
  return generateNextInvoiceNumberFromList(existingInvoices, targetDate).nextInvoiceNumber;
}

export function createEmptyForm(
  existingInvoices: Invoice[],
  companyProfile?: CompanyProfileData | null
): InvoiceForm {
  const today = new Date();
  const due = new Date(today);
  due.setDate(due.getDate() + 15);
  const companyDefaults = buildInvoiceCompanyDefaults(companyProfile);

  return {
    invoiceNumber: generateNextInvoiceNumber(existingInvoices),
    invoiceDate: today.toISOString().slice(0, 10),
    dueDate: due.toISOString().slice(0, 10),
    placeOfSupply: companyDefaults.companyState || DEFAULT_PLACE_OF_SUPPLY,

    ...companyDefaults,

    billToName: '',
    billToPhone: '',
    billToAddress: '',
    billToCity: '',
    billToState: '',
    billToCountry: 'India',
    billToPincode: '',
    billToGSTIN: '',

    items: [{ description: '', sac: DEFAULT_SAC_CODE, quantity: 1, rate: 0 }],

    gstRate: DEFAULT_GST_RATE,
    cgstRate: DEFAULT_GST_RATE / 2,
    sgstRate: DEFAULT_GST_RATE / 2,
    notes: DEFAULT_PAYMENT_TERMS,
    showAuthorizedSignatory: false,
    authorizedSignatoryName: 'Authorised Signatory',
  };
}

function resolveItems(parsedData: AnyRecord, raw: AnyRecord, totalAmount: number, taxRate: number) {
  let rawItems = parsedData.items ?? raw.items;
  if (typeof rawItems === 'string') {
    try {
      rawItems = JSON.parse(rawItems);
    } catch {
      rawItems = [];
    }
  }

  if (Array.isArray(rawItems) && rawItems.length > 0) {
    return rawItems.map((entry): InvoiceItem => {
      const item = asRecord(entry);
      return {
        description: String(item.description || item.name || DEFAULT_ITEM_DESCRIPTION),
        sac:
          item.sac !== undefined && item.sac !== null
            ? String(item.sac)
            : DEFAULT_SAC_CODE,
        quantity: Math.max(1, Number(item.quantity || item.qty || 1)),
        rate: Number(item.rate ?? item.price ?? item.amount ?? 0),
      };
    });
  }

  const taxableSubtotal = Math.round(totalAmount / (1 + taxRate / 100));
  return [
    {
      description: toText(DEFAULT_ITEM_DESCRIPTION, parsedData.description, raw.description),
      sac: DEFAULT_SAC_CODE,
      quantity: 1,
      rate: taxableSubtotal > 0 ? taxableSubtotal : totalAmount,
    },
  ];
}

/**
 * Ensures any invoice has a complete, valid InvoiceForm structure
 * so it can be previewed on-screen, edited, and printed without missing-file errors.
 */
export function getInvoiceFormData(
  inv: Invoice | BackendInvoiceRecord,
  companyProfile?: CompanyProfileData | null
): InvoiceForm {
  const companyDefaults = buildInvoiceCompanyDefaults(companyProfile);
  let parsedData: AnyRecord = {};
  const rawData = (inv as { data?: unknown }).data;

  if (typeof rawData === 'string') {
    try {
      parsedData = asRecord(JSON.parse(rawData));
    } catch (error) {
      console.warn('Failed to parse invoice.data string:', error);
    }
  } else if (rawData && typeof rawData === 'object') {
    parsedData = rawData as AnyRecord;
  }

  const raw = inv as unknown as AnyRecord;
  const invoiceDate = toText(
    todayIso(),
    parsedData.invoiceDate,
    parsedData.invoice_date,
    parsedData.date,
    raw.date,
    raw.invoice_date
  );
  const rawGstRate = Number(parsedData.gstRate ?? raw.gst_rate ?? raw.gstRate ?? 18);
  const rawCgstRate =
    parsedData.cgstRate ?? parsedData.cgst_rate ?? raw.cgst_rate ?? raw.cgstRate;
  const rawSgstRate =
    parsedData.sgstRate ?? parsedData.sgst_rate ?? raw.sgst_rate ?? raw.sgstRate;
  const cgstRate =
    rawCgstRate !== undefined && rawCgstRate !== null ? Number(rawCgstRate) : rawGstRate / 2;
  const sgstRate =
    rawSgstRate !== undefined && rawSgstRate !== null ? Number(rawSgstRate) : rawGstRate - cgstRate;
  const calculatedTaxRate = Math.round((cgstRate + sgstRate) * 100) / 100;
  const totalAmount = Number(
    (inv as Invoice).amount || parsedData.amount || parsedData.total || raw.total || 0
  );

  return {
    invoiceNumber: toText(
      '',
      parsedData.invoiceNumber,
      parsedData.invoice_number,
      raw.invoice_number,
      raw.invoiceNumber,
      inv.id
    ).trim(),
    invoiceDate,
    dueDate: toText(invoiceDate, parsedData.dueDate, parsedData.due_date),
    placeOfSupply: toText(
      DEFAULT_PLACE_OF_SUPPLY,
      parsedData.placeOfSupply,
      parsedData.place_of_supply
    ),
    status: (parsedData.status || (inv as Invoice).status || 'Pending') as InvoiceStatus,

    companyName: toEditableText(
      companyDefaults.companyName,
      parsedData.companyName,
      parsedData.company_name,
      raw.company_name,
      raw.companyName
    ),
    companyContact: toEditableText(
      companyDefaults.companyContact,
      parsedData.companyContact,
      parsedData.company_contact,
      raw.company_contact,
      raw.companyContact
    ),
    companyAddress: toEditableText(
      companyDefaults.companyAddress,
      parsedData.companyAddress,
      parsedData.company_address,
      raw.company_address,
      raw.companyAddress
    ),
    companyCity: toEditableText(
      companyDefaults.companyCity,
      parsedData.companyCity,
      parsedData.company_city,
      raw.company_city,
      raw.companyCity
    ),
    companyState: toEditableText(
      companyDefaults.companyState,
      parsedData.companyState,
      parsedData.company_state,
      raw.company_state,
      raw.companyState
    ),
    companyCountry: toEditableText(
      companyDefaults.companyCountry,
      parsedData.companyCountry,
      parsedData.company_country,
      raw.company_country,
      raw.companyCountry
    ),
    companyPincode: toEditableText(
      companyDefaults.companyPincode,
      parsedData.companyPincode,
      parsedData.company_pincode,
      raw.company_pincode,
      raw.companyPincode
    ),
    companyGSTIN: toEditableText(
      companyDefaults.companyGSTIN,
      parsedData.companyGSTIN,
      parsedData.company_gstin,
      raw.company_gstin,
      raw.companyGSTIN
    ),

    billToName: toText(
      '',
      parsedData.billToName,
      parsedData.bill_to_name,
      parsedData.client,
      (inv as Invoice).client,
      raw.bill_to_name,
      raw.billToName
    ).trim(),
    billToPhone: toEditableText(
      '',
      parsedData.billToPhone,
      parsedData.bill_to_phone,
      raw.bill_to_phone,
      raw.billToPhone,
      raw.vendor_phone,
      raw.vendorPhone,
      raw.phone
    ).trim(),
    billToAddress: toEditableText(
      DEFAULT_BILL_TO_PROFILE.billToAddress,
      parsedData.billToAddress,
      parsedData.bill_to_address,
      raw.bill_to_address,
      raw.billToAddress
    ),
    billToCity: toEditableText(
      DEFAULT_BILL_TO_PROFILE.billToCity,
      parsedData.billToCity,
      parsedData.bill_to_city,
      raw.bill_to_city,
      raw.billToCity
    ),
    billToState: toEditableText(
      DEFAULT_BILL_TO_PROFILE.billToState,
      parsedData.billToState,
      parsedData.bill_to_state,
      raw.bill_to_state,
      raw.billToState
    ),
    billToCountry: toEditableText(
      DEFAULT_BILL_TO_PROFILE.billToCountry,
      parsedData.billToCountry,
      parsedData.bill_to_country,
      raw.bill_to_country,
      raw.billToCountry
    ),
    billToPincode: toEditableText(
      DEFAULT_BILL_TO_PROFILE.billToPincode,
      parsedData.billToPincode,
      parsedData.bill_to_pincode,
      raw.bill_to_pincode,
      raw.billToPincode
    ),
    billToGSTIN: toEditableText(
      '',
      parsedData.billToGSTIN,
      parsedData.bill_to_gstin,
      raw.bill_to_gstin,
      raw.billToGSTIN
    ),

    items: resolveItems(parsedData, raw, totalAmount, calculatedTaxRate),
    gstRate: calculatedTaxRate,
    cgstRate,
    sgstRate,
    notes: toEditableText(DEFAULT_PAYMENT_TERMS, parsedData.notes, raw.notes),
    showAuthorizedSignatory: Boolean(
      parsedData.showAuthorizedSignatory ??
      raw.show_authorized_signatory ??
      raw.showAuthorizedSignatory ??
      false
    ),
    authorizedSignatoryName: toEditableText(
      'Authorised Signatory',
      parsedData.authorizedSignatoryName,
      raw.authorized_signatory_name,
      raw.authorizedSignatoryName
    ),
  };
}

export function normalizeBackendInvoice(
  item: BackendInvoiceRecord,
  companyProfile?: CompanyProfileData | null
): Invoice {
  const invoiceNumber = String(item.invoice_number || item.invoiceNumber || item.id || 'INV-000');
  const client = String(item.client || item.bill_to_name || item.billToName || 'Client');
  const amount = Number(item.amount || item.total || 0);
  const status: InvoiceStatus =
    item.status === 'Paid' || item.status === 'Overdue' ? item.status : 'Pending';
  const date = String(item.date || item.invoice_date || item.invoiceDate || todayIso());
  const storedData =
    item.data && typeof item.data === 'object' ? (item.data as InvoiceData) : undefined;

  const partial: Invoice = {
    ...(item as Record<string, unknown>),
    id: invoiceNumber,
    client,
    amount,
    status,
    date,
    data: storedData ?? (item as unknown as InvoiceData),
  };

  const fullFormData = getInvoiceFormData(partial, companyProfile);
  const invoice: Invoice = {
    id: invoiceNumber,
    client,
    amount,
    status,
    date,
    ...(item.created_at || item.createdAt
      ? { createdAt: String(item.created_at || item.createdAt) }
      : {}),
    data: {
      ...fullFormData,
      invoiceUrl: item.invoice_url || item.invoiceUrl || storedData?.invoiceUrl,
    },
  };

  if (item.id !== undefined && String(item.id) !== invoiceNumber) {
    invoice.backendId = item.id;
  }
  return invoice;
}

type SortableInvoice = {
  id: string;
  date?: string;
  createdAt?: string;
  backendId?: string | number;
  data?: { invoiceDate?: string };
};

function parseInvoiceDateMs(raw?: string): number {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return 0;

  // Normalize YYYY-MM-DD (or ISO prefixes) to UTC midnight so same-day strings match consistently
  const isoDateMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoDateMatch) {
    return Date.UTC(
      Number(isoDateMatch[1]),
      Number(isoDateMatch[2]) - 1,
      Number(isoDateMatch[3])
    );
  }

  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function parseTimestampMs(raw?: string): number {
  if (!raw) return 0;
  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function parseInvoiceNumberParts(rawId?: string): { periodScore: number; seq: number } {
  const trimmed = String(rawId || '').trim();
  if (!trimmed) return { periodScore: 0, seq: 0 };

  // Match new INV<YY><MM><A-ZZZ><001-099> format (e.g. INV2612A001 .. ZZZ099)
  const newSeq = parseInvoiceNumberSequence(trimmed);
  if (newSeq) {
    return {
      periodScore: (2000 + Number(newSeq.yy)) * 100 + Number(newSeq.mm),
      seq: newSeq.seqIndex,
    };
  }

  // Match legacy INV<YY><MM>-<seq> (e.g. INV2612-004)
  const yymmMatch = trimmed.match(/^INV(\d{2})(\d{2})-(\d+)$/i);
  if (yymmMatch) {
    const year = 2000 + Number(yymmMatch[1]);
    const month = Number(yymmMatch[2]);
    return {
      periodScore: year * 100 + month,
      seq: Number(yymmMatch[3]) || 0,
    };
  }

  // Match INV-<YYYY>-<seq> (e.g. INV-2026-005)
  const yyyyMatch = trimmed.match(/^INV-(\d{4})-(\d+)$/i);
  if (yyyyMatch) {
    return {
      periodScore: Number(yyyyMatch[1]) * 100,
      seq: Number(yyyyMatch[2]) || 0,
    };
  }

  // Fallback trailing numeric sequence (e.g. INV-001)
  const seqMatch = trimmed.match(/-(\d+)$/);
  return {
    periodScore: 0,
    seq: seqMatch ? Number(seqMatch[1]) || 0 : 0,
  };
}

/**
 * Compares two invoices in chronological order (latest to oldest),
 * falling back to invoice number period/sequence, created timestamp, and backend ID.
 */
export function compareInvoicesChronologically<T extends SortableInvoice>(a: T, b: T): number {
  const dateDiff =
    parseInvoiceDateMs(b.date || b.data?.invoiceDate) -
    parseInvoiceDateMs(a.date || a.data?.invoiceDate);
  if (dateDiff !== 0) return dateDiff;

  const numA = parseInvoiceNumberParts(a.id);
  const numB = parseInvoiceNumberParts(b.id);
  if (numB.periodScore !== numA.periodScore) return numB.periodScore - numA.periodScore;
  if (numB.seq !== numA.seq) return numB.seq - numA.seq;

  const createdDiff = parseTimestampMs(b.createdAt) - parseTimestampMs(a.createdAt);
  if (createdDiff !== 0) return createdDiff;

  const backendIdDiff = Number(b.backendId || 0) - Number(a.backendId || 0);
  if (!Number.isNaN(backendIdDiff) && backendIdDiff !== 0) return backendIdDiff;

  return String(b.id || '').localeCompare(String(a.id || ''), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

export function sortInvoicesChronologically<T extends SortableInvoice>(list: T[]): T[] {
  return [...list].sort(compareInvoicesChronologically);
}

export function mergeBackendInvoices(
  previous: Invoice[],
  backendRecords: BackendInvoiceRecord[],
  companyProfile?: CompanyProfileData | null
): Invoice[] {
  const formatted = backendRecords.map((item) => normalizeBackendInvoice(item, companyProfile));
  const previousById = new Map(previous.map((inv) => [inv.id.toLowerCase().trim(), inv]));
  const backendIds = new Set(formatted.map((inv) => inv.id.toLowerCase().trim()));

  const mergedBackend = formatted.map((backendInvoice) => {
    const localMatch = previousById.get(backendInvoice.id.toLowerCase().trim());
    if (!localMatch) return backendInvoice;
    return {
      ...backendInvoice,
      data: localMatch.data || backendInvoice.data,
      client: localMatch.client || backendInvoice.client,
      amount: localMatch.amount || backendInvoice.amount,
      status: localMatch.status || backendInvoice.status,
      date: localMatch.date || backendInvoice.date,
      createdAt: localMatch.createdAt || backendInvoice.createdAt,
    };
  });

  const localOnly = previous.filter((inv) => !backendIds.has(inv.id.toLowerCase().trim()));
  return sortInvoicesChronologically([...mergedBackend, ...localOnly]);
}

export function filterInvoices(
  invoices: Invoice[],
  searchText: string,
  statusFilter: string
): Invoice[] {
  let result = [...invoices];

  if (searchText.trim()) {
    const query = searchText.toLowerCase().trim();
    result = result.filter(
      (inv) =>
        inv.id.toLowerCase().includes(query) ||
        inv.client.toLowerCase().includes(query) ||
        String(inv.amount).includes(query) ||
        inv.date.toLowerCase().includes(query)
    );
  }

  if (statusFilter !== 'ALL') {
    const normalized = statusFilter.toLowerCase();
    result = result.filter((inv) => inv.status.toLowerCase() === normalized);
  }

  return sortInvoicesChronologically(result);
}
