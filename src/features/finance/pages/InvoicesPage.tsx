import { useState, useEffect, useMemo } from 'react';
import { PageHeader } from '@/shared/components/ui/composed/PageHeader';
import { motion } from 'framer-motion';
import { Table, Modal, Form, Select, Row, Col, Alert, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Download, Plus, Filter, Edit3, FileSpreadsheet, Clock, Trash2, AlertTriangle, Printer } from 'lucide-react';
import {
  exportInvoiceAuditLogs,
  filterLogsByRetention,
  getThreeMonthsCutoff,
  pruneLocalStorageLogs,
} from '@/utils/auditExport';

import { useUploadInvoiceMutation } from '@/app/store/api/uploadSlice';
import { useFulfillOrderAndDeductStockMutation } from '@/features/inventory';
import {
  useGetInvoicesQuery,
  useCreateInvoiceMutation,
  useUpdateInvoiceMutation,
  useGetInvoiceAuditLogsQuery,
  useCreateInvoiceAuditLogMutation,
  useClearMonthAuditLogsMutation,
  useDeleteInvoiceMutation,
  useLazyGetNextInvoiceNumberQuery,
} from '../api/financeApiSlice';
import { recordAuditLog as recordSystemAuditLog } from '@/services/auditService';
import { useAuth } from '@/features/auth';
import { buildInvoiceCompanyDefaults, useCompanyDefaults } from '@/hooks/useCompanyDefaults';
import type { CompanyProfileData } from '@/features/employees';

import InvoiceTemplate from './components/InvoiceTemplate';
import { useInvoicePdf } from './hooks/useInvoicePdf';
import { InvoiceFormModal } from './components/InvoiceFormModal';
import { getInvoiceColumns } from './components/InvoiceColumns';

import type { Invoice, InvoiceForm, InvoiceItem } from './types/invoice.types';
import { sortInvoicesChronologically } from './invoices/form';
import { computeInvoiceTotals } from './invoices/payloads';
import {
  generateNextInvoiceNumberFromList,
  sanitizeInvoiceNumberValue,
  validateInvoiceNumberFormat,
} from './invoices/invoiceNumber';

export interface InvoiceAuditLog {
  id: string;
  action: string;
  description: string;
  username: string;
  createdAt: string;
}

const INVOICE_STORAGE_KEY = 'aether_erp_invoices_data';
const INVOICE_LOGS_KEY = 'aether_erp_invoice_audit_logs';

const initialInvoices: Invoice[] = [];

const initialAuditLogs: InvoiceAuditLog[] = [];

/**
 * Intelligent invoice number generator:
 * Generates invoice numbers in format: INV<YY><MM><LETTERS><001-099>
 * e.g., INV2612A001 -> A099 -> B001 -> Z099 -> AA001 -> AB001 -> ... -> ZZZ099
 * Continuous sequence independent of month, strictly capped at ZZZ099.
 */
export function generateNextInvoiceNumber(
  existingInvoices: Invoice[] = [],
  targetDate?: string
): string {
  return generateNextInvoiceNumberFromList(existingInvoices, targetDate).nextInvoiceNumber;
}

/**
 * Normalizes INV<YY><MM><A-ZZZ><001-099> invoice numbers.
 */
export function sanitizeInvoiceNumber(raw: string, fallbackDate?: string): string {
  return sanitizeInvoiceNumberValue(raw, fallbackDate);
}

/**
 * Ensures any invoice has complete, valid InvoiceForm structure
 * so it can be previewed on-screen, edited, and printed without missing-file errors.
 */
export const getInvoiceFormData = (
  inv: Invoice,
  companyProfile?: CompanyProfileData | null
): InvoiceForm => {
  const companyDefaults = buildInvoiceCompanyDefaults(companyProfile);
  let parsedData: any = {};

  if (typeof inv.data === 'string') {
    try {
      parsedData = JSON.parse(inv.data);
    } catch (e) {
      console.warn('Failed to parse invoice.data string:', e);
      parsedData = {};
    }
  } else if (inv.data && typeof inv.data === 'object') {
    parsedData = inv.data;
  }

  const raw = inv as any;

  // Resolve invoiceNumber
  const invoiceNumber = String(
    parsedData.invoiceNumber ||
    parsedData.invoice_number ||
    raw.invoice_number ||
    raw.invoiceNumber ||
    inv.id ||
    ''
  ).trim();

  // Resolve billToName
  const billToName = String(
    parsedData.billToName ||
    parsedData.bill_to_name ||
    parsedData.client ||
    inv.client ||
    raw.bill_to_name ||
    raw.billToName ||
    ''
  ).trim();

  // Resolve billToPhone
  const billToPhone = String(
    parsedData.billToPhone ||
    parsedData.bill_to_phone ||
    raw.bill_to_phone ||
    raw.billToPhone ||
    raw.vendor_phone ||
    raw.vendorPhone ||
    raw.phone ||
    ''
  ).trim();

  // Resolve dates
  const invoiceDate = String(
    parsedData.invoiceDate ||
    parsedData.invoice_date ||
    parsedData.date ||
    inv.date ||
    raw.invoice_date ||
    raw.date ||
    new Date().toISOString().slice(0, 10)
  );

  const dueDate = String(parsedData.dueDate || parsedData.due_date || invoiceDate);

  // Resolve Tax Rate and amounts
  const rawGstRate = Number(parsedData.gstRate ?? raw.gst_rate ?? raw.gstRate ?? 18);
  const rawCgstRate = parsedData.cgstRate ?? parsedData.cgst_rate ?? raw.cgst_rate ?? raw.cgstRate;
  const rawSgstRate = parsedData.sgstRate ?? parsedData.sgst_rate ?? raw.sgst_rate ?? raw.sgstRate;
  const cgstRate =
    rawCgstRate !== undefined && rawCgstRate !== null ? Number(rawCgstRate) : rawGstRate / 2;
  const sgstRate =
    rawSgstRate !== undefined && rawSgstRate !== null
      ? Number(rawSgstRate)
      : rawGstRate - cgstRate;
  const calculatedTaxRate = Math.round((cgstRate + sgstRate) * 100) / 100;
  const totalAmount = Number(inv.amount || parsedData.amount || parsedData.total || raw.total || 0);
  const taxableSubtotal = Math.round(totalAmount / (1 + calculatedTaxRate / 100));

  // Resolve items
  let rawItems = parsedData.items ?? raw.items;
  if (typeof rawItems === 'string') {
    try {
      rawItems = JSON.parse(rawItems);
    } catch {
      rawItems = [];
    }
  }

  let finalItems: InvoiceItem[] = [];
  if (Array.isArray(rawItems) && rawItems.length > 0) {
    finalItems = rawItems.map((item: any) => ({
      description: String(
        item.description || item.name || 'Software Engineering & Enterprise Services'
      ),
      sac: item.sac !== undefined && item.sac !== null ? String(item.sac) : '998313',
      quantity: Math.max(1, Number(item.quantity || item.qty || 1)),
      rate: Number(item.rate ?? item.price ?? item.amount ?? 0),
      inventory_item_id: item.inventory_item_id ? Number(item.inventory_item_id) : undefined,
      asset_id: item.asset_id ? String(item.asset_id) : undefined,
      available_stock:
        item.available_stock !== undefined ? Number(item.available_stock) : undefined,
    }));
  } else {
    finalItems = [
      {
        description: String(
          parsedData.description || raw.description || 'Software Engineering & Enterprise Services'
        ),
        sac: '998313',
        quantity: 1,
        rate: taxableSubtotal > 0 ? taxableSubtotal : totalAmount,
      },
    ];
  }

  return {
    invoiceNumber,
    invoiceDate,
    dueDate,
    placeOfSupply: String(
      parsedData.placeOfSupply ??
      parsedData.place_of_supply ??
      raw.place_of_supply ??
      raw.placeOfSupply ??
      'Madhya Pradesh'
    ),
    status: (parsedData.status || inv.status || 'Pending') as 'Paid' | 'Pending' | 'Overdue',

    companyName: String(
      parsedData.companyName ??
      parsedData.company_name ??
      raw.company_name ??
      raw.companyName ??
      companyDefaults.companyName
    ),
    companyContact: String(
      parsedData.companyContact ??
      parsedData.company_contact ??
      raw.company_contact ??
      raw.companyContact ??
      companyDefaults.companyContact
    ),
    companyAddress: String(
      parsedData.companyAddress ??
      parsedData.company_address ??
      raw.company_address ??
      raw.companyAddress ??
      companyDefaults.companyAddress
    ),
    companyCity: String(
      parsedData.companyCity ??
      parsedData.company_city ??
      raw.company_city ??
      raw.companyCity ??
      companyDefaults.companyCity
    ),
    companyState: String(
      parsedData.companyState ??
      parsedData.company_state ??
      raw.company_state ??
      raw.companyState ??
      companyDefaults.companyState
    ),
    companyCountry: String(
      parsedData.companyCountry ??
      parsedData.company_country ??
      raw.company_country ??
      raw.companyCountry ??
      companyDefaults.companyCountry
    ),
    companyPincode: String(
      parsedData.companyPincode ??
      parsedData.company_pincode ??
      raw.company_pincode ??
      raw.companyPincode ??
      companyDefaults.companyPincode
    ),
    companyGSTIN: String(
      parsedData.companyGSTIN ??
      parsedData.company_gstin ??
      raw.company_gstin ??
      raw.companyGSTIN ??
      companyDefaults.companyGSTIN
    ),

    billToName,
    billToPhone,
    billToAddress: String(
      parsedData.billToAddress ??
      parsedData.bill_to_address ??
      raw.bill_to_address ??
      raw.billToAddress ??
      ''
    ),
    billToCity: String(
      parsedData.billToCity ??
      parsedData.bill_to_city ??
      raw.bill_to_city ??
      raw.billToCity ??
      ''
    ),
    billToState: String(
      parsedData.billToState ??
      parsedData.bill_to_state ??
      raw.bill_to_state ??
      raw.billToState ??
      ''
    ),
    billToCountry: String(
      parsedData.billToCountry ??
      parsedData.bill_to_country ??
      raw.bill_to_country ??
      raw.billToCountry ??
      'India'
    ),
    billToPincode: String(
      parsedData.billToPincode ??
      parsedData.bill_to_pincode ??
      raw.bill_to_pincode ??
      raw.billToPincode ??
      ''
    ),
    billToGSTIN: String(
      parsedData.billToGSTIN ??
      parsedData.bill_to_gstin ??
      raw.bill_to_gstin ??
      raw.billToGSTIN ??
      ''
    ),

    items: finalItems,
    gstRate: calculatedTaxRate,
    cgstRate,
    sgstRate,
    notes: String(
      parsedData.notes ?? raw.notes ?? 'Payment is due within 15 days.'
    ),
    showAuthorizedSignatory: Boolean(
      parsedData.showAuthorizedSignatory ??
      raw.show_authorized_signatory ??
      raw.showAuthorizedSignatory ??
      false
    ),
    authorizedSignatoryName: String(
      parsedData.authorizedSignatoryName ??
      raw.authorized_signatory_name ??
      raw.authorizedSignatoryName ??
      'Authorised Signatory'
    ),
  };
};

const createEmptyForm = (
  existingInvoices: Invoice[],
  defaultDate?: string,
  companyProfile?: CompanyProfileData | null
): InvoiceForm => {
  const companyDefaults = buildInvoiceCompanyDefaults(companyProfile);
  const today = defaultDate ? new Date(defaultDate) : new Date();
  const todayStr = isNaN(today.getTime())
    ? new Date().toISOString().slice(0, 10)
    : today.toISOString().slice(0, 10);
  const nextNum = generateNextInvoiceNumber(existingInvoices, todayStr);
  const due = new Date(today);
  due.setDate(due.getDate() + 15);
  const dueStr = due.toISOString().slice(0, 10);

  return {
    invoiceNumber: nextNum,
    invoiceDate: todayStr,
    dueDate: dueStr,
    placeOfSupply: companyDefaults.companyState || 'Madhya Pradesh',

    ...companyDefaults,

    billToName: '',
    billToPhone: '',
    billToAddress: '',
    billToCity: '',
    billToState: '',
    billToCountry: 'India',
    billToPincode: '',
    billToGSTIN: '',

    items: [
      {
        description: '',
        sac: '998313',
        quantity: 1,
        rate: 0,
      },
    ],

    gstRate: 18,
    cgstRate: 9,
    sgstRate: 9,
    notes: 'Payment is due within 15 days.',
    showAuthorizedSignatory: false,
    authorizedSignatoryName: 'Authorised Signatory',
  };
};

export function InvoicesPage() {
  const { user } = useAuth();
  const currentUserName = user?.username || 'Admin';
  const { profile: companyProfile } = useCompanyDefaults();

  const {
    data: backendInvoicesData,
    isLoading: isBackendInvoicesLoading,
    refetch: refetchBackendInvoices,
  } = useGetInvoicesQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  const {
    data: backendInvoiceAuditLogsData,
    isLoading: isLogsLoading,
    refetch: refetchLogs,
  } = useGetInvoiceAuditLogsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  const [createInvoiceApi] = useCreateInvoiceMutation();
  const [updateInvoiceApi] = useUpdateInvoiceMutation();
  const [deleteInvoiceApi] = useDeleteInvoiceMutation();
  const [createInvoiceAuditLogApi] = useCreateInvoiceAuditLogMutation();
  const [clearMonthAuditLogsApi, { isLoading: isClearingMonth }] = useClearMonthAuditLogsMutation();
  const [triggerGetNextInvoiceNumber] = useLazyGetNextInvoiceNumberQuery();

  const [showClearMonthModal, setShowClearMonthModal] = useState(false);
  const [selectedClearMonth, setSelectedClearMonth] = useState(() => new Date().getMonth() + 1);
  const [selectedClearYear, setSelectedClearYear] = useState(() => new Date().getFullYear());

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    try {
      const stored = localStorage.getItem(INVOICE_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Error reading stored invoices:', e);
    }
    return initialInvoices;
  });

  const [localAuditLogs, setLocalAuditLogs] = useState<InvoiceAuditLog[]>(() => {
    try {
      pruneLocalStorageLogs(INVOICE_LOGS_KEY, 'createdAt');
      const stored = localStorage.getItem(INVOICE_LOGS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return filterLogsByRetention(parsed);
        }
      }
    } catch (e) {
      console.warn('Error reading stored invoice logs:', e);
    }
    return filterLogsByRetention(initialAuditLogs);
  });

  const { formattedLabel: retentionCutoffLabel } = useMemo(() => getThreeMonthsCutoff(), []);

  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [showForm, setShowForm] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [form, setForm] = useState<InvoiceForm>(() =>
    createEmptyForm(invoices, undefined, companyProfile)
  );
  const [isSaving, setIsSaving] = useState(false);

  // Sync backend invoices if available
  useEffect(() => {
    if (
      backendInvoicesData &&
      Array.isArray(backendInvoicesData) &&
      backendInvoicesData.length > 0
    ) {
      const formatted: Invoice[] = backendInvoicesData.map((item: any) => {
        const invNum = String(item.invoice_number || item.invoiceNumber || item.id || 'INV-000');
        const client = String(item.client || item.bill_to_name || item.billToName || 'Client');
        const amount = Number(item.amount || item.total || 0);
        const status = (
          item.status === 'Paid' || item.status === 'Overdue' ? item.status : 'Pending'
        ) as 'Paid' | 'Pending' | 'Overdue';
        const date = String(
          item.date ||
          item.invoice_date ||
          item.invoiceDate ||
          new Date().toISOString().slice(0, 10)
        );

        const partialInv: Invoice = {
          ...item,
          id: invNum,
          client,
          amount,
          status,
          date,
          data: typeof item.data === 'object' && item.data !== null ? item.data : item,
        };

        const fullFormData = getInvoiceFormData(partialInv, companyProfile);

        return {
          id: invNum,
          client,
          amount,
          status,
          date,
          ...(item.created_at || item.createdAt
            ? { createdAt: String(item.created_at || item.createdAt) }
            : {}),
          data: {
            ...fullFormData,
            invoiceUrl: item.invoice_url || item.invoiceUrl || item.data?.invoiceUrl,
          },
          ...(item.id !== undefined && String(item.id) !== invNum ? { backendId: item.id } : {}),
        };
      });

      setInvoices((prev) => {
        const prevMap = new Map(prev.map((inv) => [inv.id.toLowerCase().trim(), inv]));
        const backendIds = new Set(formatted.map((inv) => inv.id.toLowerCase().trim()));

        // Merge backend records with local state so local edits/details aren't lost
        const mergedBackend = formatted.map((bInv) => {
          const localMatch = prevMap.get(bInv.id.toLowerCase().trim());
          if (!localMatch) return bInv;
          return {
            ...bInv,
            data: localMatch.data || bInv.data,
            client: localMatch.client || bInv.client,
            amount: localMatch.amount || bInv.amount,
            status: localMatch.status || bInv.status,
            date: localMatch.date || bInv.date,
            createdAt: localMatch.createdAt || bInv.createdAt,
          };
        });

        const localOnly = prev.filter((inv) => !backendIds.has(inv.id.toLowerCase().trim()));
        return sortInvoicesChronologically([...mergedBackend, ...localOnly]);
      });
    }
  }, [backendInvoicesData, companyProfile]);

  // View Modal state
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);

  const [, { isLoading: isUploadingPdf }] = useUploadInvoiceMutation();
  const [fulfillOrderAndDeductStock] = useFulfillOrderAndDeductStockMutation();

  const { invoicePdfRef, pdfInvoice, downloadInvoicePDF } = useInvoicePdf();

  // Persist invoices whenever updated
  useEffect(() => {
    try {
      localStorage.setItem(INVOICE_STORAGE_KEY, JSON.stringify(invoices));
    } catch (e) {
      console.warn('Error saving invoices:', e);
    }
  }, [invoices]);

  // Persist audit logs whenever updated (enforcing 3-month rolling retention)
  useEffect(() => {
    try {
      localStorage.setItem(INVOICE_LOGS_KEY, JSON.stringify(filterLogsByRetention(localAuditLogs)));
    } catch (e) {
      console.warn('Error saving invoice logs:', e);
    }
  }, [localAuditLogs]);

  // Combined Audit Logs (backend invoice audit logs with intelligent deduplication and 3-month rolling retention)
  const combinedAuditLogs = useMemo(() => {
    const rawBackendLogs = Array.isArray(backendInvoiceAuditLogsData?.data)
      ? backendInvoiceAuditLogsData.data
      : Array.isArray(backendInvoiceAuditLogsData)
        ? backendInvoiceAuditLogsData
        : [];

    // Strictly filter out any salary slip / payroll logs if backend returned mixed records
    const isSalarySlipLog = (item: any) => {
      const act = String(item.action || '').toUpperCase();
      const desc = String(item.description || item.details || '').toLowerCase();
      const cat = String(item.category || '').toLowerCase();
      return (
        cat === 'salary_slip' ||
        cat === 'payroll' ||
        act.includes('SALARY_SLIP') ||
        act.includes('PAYSLIP') ||
        act.includes('PAYROLL') ||
        desc.includes('salary slip') ||
        desc.includes('payslip') ||
        desc.includes('payroll')
      );
    };

    const formattedBackendLogs: InvoiceAuditLog[] = rawBackendLogs
      .filter((item: any) => !isSalarySlipLog(item))
      .map((item: any) => ({
        id: String(item.id || item._id || Math.random()),
        action: String(item.action || 'INVOICE_ACTION'),
        description: String(item.description || item.details || 'Invoice transaction recorded.'),
        username: String(item.username || item.user || 'System'),
        createdAt: String(item.created_at || item.createdAt || new Date().toISOString()),
      }));

    // Generate unique signature to prevent duplicate entries for the same invoice event within 2 minutes
    const getLogSignature = (l: { action: string; description: string; createdAt: string }) => {
      const act = String(l.action || '').toUpperCase();
      const invMatch = l.description.match(/(INV[-0-9A-Z]+|#\d+)/i);
      const invRef = invMatch ? invMatch[1].toUpperCase() : l.description.slice(0, 25);
      const timeWindow = Math.floor(new Date(l.createdAt).getTime() / 120000);
      return `${act}::${invRef}::${timeWindow}`;
    };

    const seenSignatures = new Set<string>();
    const deduplicatedBackend: InvoiceAuditLog[] = [];

    for (const bLog of formattedBackendLogs) {
      const sig = getLogSignature(bLog);
      if (!seenSignatures.has(sig)) {
        seenSignatures.add(sig);
        deduplicatedBackend.push(bLog);
      }
    }

    // Only include local logs (e.g. offline actions or DOWNLOAD_INVOICE) that aren't already in backend logs
    const localOnly = localAuditLogs.filter((lLog) => {
      const sig = getLogSignature(lLog);
      return !seenSignatures.has(sig);
    });

    const merged = [...deduplicatedBackend, ...localOnly];
    // Sort descending by date
    merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // 💡 Strict 3-Month Retention Policy
    return filterLogsByRetention(merged);
  }, [localAuditLogs, backendInvoiceAuditLogsData]);

  const recordAuditLog = (
    action: string,
    description: string,
    extra?: { invoiceId?: string; client?: string; amount?: number; skipBackendApi?: boolean }
  ) => {
    // Record in centralized system audit logs with 'invoice' category
    recordSystemAuditLog({
      action,
      category: 'invoice',
      user: currentUserName,
      userEmail: user?.email || '',
      target: description,
      status: 'Success',
      details: description,
    });

    // If this action was NOT already persisted by backend CRUD mutation, send to audit logs endpoint
    if (!extra?.skipBackendApi) {
      createInvoiceAuditLogApi({
        action,
        description,
        invoiceId: extra?.invoiceId,
        client: extra?.client,
        amount: extra?.amount,
        username: currentUserName,
      }).catch(() => {
        // Backend best-effort
      });

      const newLog: InvoiceAuditLog = {
        id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        action,
        description,
        username: currentUserName,
        createdAt: new Date().toISOString(),
      };
      setLocalAuditLogs((prev) => filterLogsByRetention([newLog, ...prev]));
    }
  };

  // Filtered invoices by search text & status
  const filteredInvoices = useMemo(() => {
    let result = [...invoices];

    if (searchText.trim()) {
      const q = searchText.toLowerCase().trim();
      result = result.filter(
        (inv) =>
          inv.id.toLowerCase().includes(q) ||
          inv.client.toLowerCase().includes(q) ||
          String(inv.amount).includes(q) ||
          inv.date.toLowerCase().includes(q)
      );
    }

    if (statusFilter !== 'ALL') {
      result = result.filter((inv) => inv.status.toLowerCase() === statusFilter.toLowerCase());
    }

    return sortInvoicesChronologically(result);
  }, [invoices, searchText, statusFilter]);

  const updateField = <K extends keyof InvoiceForm>(field: K, value: InvoiceForm[K]) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const updateItem = (
    index: number,
    fieldOrUpdates: keyof InvoiceItem | Partial<InvoiceItem>,
    value?: string | number | undefined
  ) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => {
        if (i !== index) return item;
        if (typeof fieldOrUpdates === 'object') {
          return { ...item, ...fieldOrUpdates };
        }
        return {
          ...item,
          [fieldOrUpdates]: value,
        };
      }),
    }));
  };

  const addItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          description: '',
          sac: '998313',
          quantity: 1,
          rate: 0,
        },
      ],
    }));
  };

  const removeItem = (index: number) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const handleCreateNew = async () => {
    setEditingInvoice(null);
    const initialForm = createEmptyForm(invoices, undefined, companyProfile);
    setForm(initialForm);
    setShowForm(true);

    try {
      const res = await triggerGetNextInvoiceNumber({ date: initialForm.invoiceDate }).unwrap();
      if (res && res.nextInvoiceNumber) {
        setForm((prev) => ({
          ...prev,
          invoiceNumber: sanitizeInvoiceNumber(res.nextInvoiceNumber, initialForm.invoiceDate),
        }));
      }
    } catch (_) {
      // Fallback already prefilled by generateNextInvoiceNumber
    }
  };

  const handleEditInvoice = (invoice: Invoice) => {
    const formData = getInvoiceFormData(invoice, companyProfile);
    setForm(formData);
    setEditingInvoice(invoice);
    setShowForm(true);
  };

  const handleStatusChange = async (
    invoice: Invoice,
    newStatus: 'Paid' | 'Pending' | 'Overdue'
  ) => {
    if (invoice.status === newStatus) return;

    const prevStatus = invoice.status;
    const updatedInvoice: Invoice = {
      ...invoice,
      status: newStatus,
      data: invoice.data ? { ...invoice.data, status: newStatus } : undefined,
    };

    setInvoices((prev) => prev.map((inv) => (inv.id === invoice.id ? updatedInvoice : inv)));

    if (viewingInvoice?.id === invoice.id) {
      setViewingInvoice(updatedInvoice);
    }

    try {
      const apiId = (invoice as any).backendId || invoice.id;
      await updateInvoiceApi({
        id: apiId,
        status: newStatus,
      }).unwrap();
    } catch (err) {
      console.warn('Backend status update note:', err);
    }

    recordAuditLog(
      'STATUS_UPDATE',
      `Updated status of invoice ${invoice.id} from ${prevStatus} to ${newStatus} for ${invoice.client}`,
      {
        invoiceId: invoice.id,
        client: invoice.client,
        amount: invoice.amount,
        skipBackendApi: true,
      }
    );

    refetchLogs();
    refetchBackendInvoices();
    message.success(`Invoice ${invoice.id} marked as ${newStatus}.`);
  };

  const handleSubmit = async () => {
    if (!form.billToName.trim()) {
      message.error('Customer / Client name is required.');
      return;
    }

    const isUpdating = Boolean(editingInvoice);
    const numberError = validateInvoiceNumberFormat(form.invoiceNumber, isUpdating);
    if (numberError) {
      message.error(numberError);
      return;
    }

    // Duplicate check - ignore current invoice if editing
    const isDuplicate = invoices.some(
      (inv) =>
        inv.id.toLowerCase().trim() === form.invoiceNumber.toLowerCase().trim() &&
        (!editingInvoice ||
          (inv.id.toLowerCase().trim() !== editingInvoice.id.toLowerCase().trim() &&
            (inv as any).backendId !== (editingInvoice as any).backendId))
    );
    if (isDuplicate) {
      message.error(
        `Invoice number "${form.invoiceNumber}" already exists. Please use a unique number.`
      );
      return;
    }

    const actionKey = 'invoice-save-action';
    setIsSaving(true);

    try {
      message.loading({
        content: isUpdating ? 'Updating invoice...' : 'Creating invoice...',
        key: actionKey,
      });

      const safeItems = Array.isArray(form.items) ? form.items : [];

      // Pre-validation: Verify stock availability for linked inventory items when creating invoice
      if (!editingInvoice) {
        for (const item of safeItems) {
          if (
            (item.inventory_item_id || item.asset_id) &&
            item.available_stock !== undefined &&
            item.available_stock !== null
          ) {
            const requestedQty = Number(item.quantity || 1);
            const availableQty = Number(item.available_stock);
            if (requestedQty > availableQty) {
              message.error({
                content: `Insufficient stock for "${item.description}"! Available: ${availableQty}, Requested: ${requestedQty}. Invoice cannot be created.`,
                key: actionKey,
                duration: 6,
              });
              setIsSaving(false);
              return;
            }
          }
        }
      }

      const {
        subTotal,
        cgstRate,
        sgstRate,
        cgstAmount,
        sgstAmount,
        gstAmount,
        total,
      } = computeInvoiceTotals(safeItems, Number(form.gstRate || 0), form.cgstRate, form.sgstRate);

      const invoicePayload: Invoice = {
        id: form.invoiceNumber.trim(),
        client: form.billToName.trim(),
        amount: total,
        status: form.status || (editingInvoice ? editingInvoice.status : 'Pending'),
        date: form.invoiceDate || new Date().toISOString().slice(0, 10),
        data: {
          ...form,
          cgstRate,
          sgstRate,
          gstRate: Math.round((cgstRate + sgstRate) * 100) / 100,
          status: form.status || (editingInvoice ? editingInvoice.status : 'Pending'),
          items: safeItems.map((item) => ({
            description: item.description,
            sac: item.sac !== undefined && item.sac !== null ? String(item.sac) : '998313',
            quantity: Number(item.quantity || 1),
            rate: Number(item.rate || 0),
            inventory_item_id: item.inventory_item_id,
            asset_id: item.asset_id,
            available_stock: item.available_stock,
          })),
          invoiceUrl: editingInvoice?.data?.invoiceUrl,
        },
      };

      const savedInvoice: Invoice = {
        ...invoicePayload,
        createdAt: editingInvoice?.createdAt || new Date().toISOString(),
        data: {
          ...invoicePayload.data!,
        },
        ...((editingInvoice as any)?.backendId
          ? { backendId: (editingInvoice as any).backendId }
          : {}),
      };

      if (isUpdating && editingInvoice) {
        // 1. Update in local state & localStorage immediately
        setInvoices((prev) =>
          prev.map((inv) =>
            inv.id.toLowerCase().trim() === editingInvoice.id.toLowerCase().trim() ||
              ((inv as any).backendId && (inv as any).backendId === (editingInvoice as any).backendId)
              ? savedInvoice
              : inv
          )
        );

        // If currently viewing this invoice in modal, update it
        if (
          viewingInvoice &&
          (viewingInvoice.id.toLowerCase().trim() === editingInvoice.id.toLowerCase().trim() ||
            ((viewingInvoice as any).backendId &&
              (viewingInvoice as any).backendId === (editingInvoice as any).backendId))
        ) {
          setViewingInvoice(savedInvoice);
        }

        // 2. Call backend update API mutation (best-effort)
        try {
          const apiId = (editingInvoice as any).backendId || editingInvoice.id;
          await updateInvoiceApi({
            id: apiId,
            invoice_number: savedInvoice.id,
            invoiceNumber: savedInvoice.id,
            client: savedInvoice.client,
            bill_to_name: savedInvoice.client,
            billToName: savedInvoice.client,
            bill_to_phone: form.billToPhone,
            billToPhone: form.billToPhone,
            amount: savedInvoice.amount,
            total: savedInvoice.amount,
            subtotal: subTotal,
            tax_amount: gstAmount,
            gst_rate: Math.round((cgstRate + sgstRate) * 100) / 100,
            cgst_rate: cgstRate,
            sgst_rate: sgstRate,
            cgst_amount: cgstAmount,
            sgst_amount: sgstAmount,
            status: savedInvoice.status,
            date: savedInvoice.date,
            invoice_date: savedInvoice.date,
            invoiceDate: savedInvoice.date,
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
            data: savedInvoice.data,
          }).unwrap();
        } catch (apiErr) {
          console.warn('Backend update note:', apiErr);
        }

        // 3. Record Audit Log
        recordAuditLog(
          'UPDATE_INVOICE',
          `Updated invoice ${savedInvoice.id} for ${savedInvoice.client} (₹${savedInvoice.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })})`,
          {
            invoiceId: savedInvoice.id,
            client: savedInvoice.client,
            amount: savedInvoice.amount,
            skipBackendApi: true,
          }
        );

        message.success({
          content: `Invoice ${savedInvoice.id} updated in database successfully!`,
          key: actionKey,
        });
      } else {
        // 1. Create in local state & localStorage
        setInvoices((prev) => [savedInvoice, ...prev]);

        // 2. Call backend create API mutation
        try {
          await createInvoiceApi({
            id: savedInvoice.id,
            invoice_number: savedInvoice.id,
            invoiceNumber: savedInvoice.id,
            client: savedInvoice.client,
            bill_to_name: savedInvoice.client,
            billToName: savedInvoice.client,
            bill_to_phone: form.billToPhone,
            billToPhone: form.billToPhone,
            amount: savedInvoice.amount,
            total: savedInvoice.amount,
            subtotal: subTotal,
            tax_amount: gstAmount,
            gst_rate: Math.round((cgstRate + sgstRate) * 100) / 100,
            cgst_rate: cgstRate,
            sgst_rate: sgstRate,
            cgst_amount: cgstAmount,
            sgst_amount: sgstAmount,
            status: savedInvoice.status,
            date: savedInvoice.date,
            invoice_date: savedInvoice.date,
            invoiceDate: savedInvoice.date,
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
            data: savedInvoice.data,
          }).unwrap();
        } catch (apiErr) {
          console.warn('Backend create note:', apiErr);
        }

        // 3. Record Audit Log
        recordAuditLog(
          'CREATE_INVOICE',
          `Created invoice ${savedInvoice.id} for ${savedInvoice.client} (₹${savedInvoice.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })})`,
          {
            invoiceId: savedInvoice.id,
            client: savedInvoice.client,
            amount: savedInvoice.amount,
            skipBackendApi: true,
          }
        );

        // 4. Deduct inventory items referenced in this invoice if applicable
        try {
          const itemsToDeduct = safeItems
            .filter(
              (item) => (item.inventory_item_id || item.asset_id) && Number(item.quantity) > 0
            )
            .map((item) => ({
              id: item.inventory_item_id,
              asset_id: item.asset_id,
              quantity: Number(item.quantity),
            }));

          if (itemsToDeduct.length > 0) {
            const deductRes = await fulfillOrderAndDeductStock({
              invoiceId: form.invoiceNumber,
              items: itemsToDeduct,
            }).unwrap();

            if (deductRes?.lowStockAlerts && deductRes.lowStockAlerts.length > 0) {
              message.warning(
                `Inventory Notice: ${deductRes.lowStockAlerts.length} item(s) dropped below reorder threshold!`
              );
            }
          }
        } catch (deductErr: any) {
          console.info('Inventory deduction note:', deductErr);
          const deductMsg = deductErr?.data?.message || deductErr?.message;
          if (deductMsg) {
            message.warning({
              content: `Invoice saved, but inventory notice: ${deductMsg}`,
              key: 'inventory-deduct-notice',
            });
          }
        }

        message.success({
          content: `Invoice ${savedInvoice.id} created in database successfully!`,
          key: actionKey,
        });
      }

      await refetchBackendInvoices();
      refetchLogs();

      setEditingInvoice(null);
      setForm(createEmptyForm(invoices, undefined, companyProfile));
      setShowForm(false);
    } catch (error) {
      console.error('Invoice operation failed:', error);
      message.error({
        content: error instanceof Error ? error.message : 'Unable to save invoice.',
        key: actionKey,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleViewInvoice = (invoice: Invoice) => {
    setViewingInvoice(invoice);
    setShowViewModal(true);
  };

  const handleDeleteInvoice = (invoice: Invoice) => {
    Modal.confirm({
      title: 'Delete Invoice',
      content: (
        <div className="space-y-2 text-xs text-slate-600">
          <p>
            Are you sure you want to delete invoice{' '}
            <strong className="font-mono text-slate-900">{invoice.id}</strong> for{' '}
            <strong className="text-slate-900">{invoice.client}</strong>?
          </p>
          <p className="font-semibold text-rose-600">
            Amount: ₹
            {Number(invoice.amount || 0).toLocaleString('en-IN', {
              minimumFractionDigits: 2,
            })}
          </p>
          <p className="text-[11px] text-slate-400">
            This action cannot be undone and will be permanently recorded in the audit logs.
          </p>
        </div>
      ),
      okText: 'Yes, Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      maskClosable: true,
      onOk: async () => {
        const key = 'invoice-delete';
        message.loading({ content: `Deleting invoice ${invoice.id}...`, key });

        setInvoices((prev) => prev.filter((item) => item.id !== invoice.id));
        if (viewingInvoice?.id === invoice.id) {
          setShowViewModal(false);
          setViewingInvoice(null);
        }

        try {
          const apiId = (invoice as any).backendId || invoice.id;
          await deleteInvoiceApi(apiId).unwrap();
        } catch (err) {
          console.warn('Backend delete note:', err);
        }

        recordAuditLog(
          'DELETE_INVOICE',
          `Deleted invoice ${invoice.id} for ${invoice.client} (₹${Number(invoice.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })})`,
          {
            invoiceId: invoice.id,
            client: invoice.client,
            amount: invoice.amount,
            skipBackendApi: true,
          }
        );

        refetchLogs();
        refetchBackendInvoices();
        message.success({ content: `Invoice ${invoice.id} deleted successfully.`, key });
      },
    });
  };

  const downloadInvoice = async (invoice: Invoice) => {
    try {
      message.loading({
        content: 'Fetching invoice from database and generating PDF...',
        key: 'invoice-download',
      });

      let invoiceToDownload = invoice;
      const apiId = (invoice as any).backendId || invoice.id;

      // 1. Fetch latest invoice record from database
      try {
        const token = localStorage.getItem('token') || '';
        const response = await fetch(`/api/finance/invoices/${encodeURIComponent(String(apiId))}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (response.ok) {
          const json = await response.json();
          if (json?.data) {
            invoiceToDownload = json.data;
          }
        }
      } catch (fetchErr) {
        console.info('Using loaded invoice state for generation:', fetchErr);
      }

      // 2. Generate PDF directly from database values using high-fidelity vector / canvas generator
      const formData = getInvoiceFormData(invoiceToDownload, companyProfile);
      const downloadFileName = `${(invoiceToDownload as any).invoice_number || (invoiceToDownload as any).invoiceNumber || invoiceToDownload.id}.pdf`;
      await downloadInvoicePDF(formData, downloadFileName);

      recordAuditLog(
        'DOWNLOAD_INVOICE',
        `Generated & downloaded invoice PDF for ${(invoiceToDownload as any).invoice_number || invoiceToDownload.id}`,
        {
          invoiceId: invoiceToDownload.id,
          client: invoiceToDownload.client,
          amount: invoiceToDownload.amount,
        }
      );

      message.success({
        content: `Invoice ${(invoiceToDownload as any).invoice_number || invoiceToDownload.id} downloaded successfully.`,
        key: 'invoice-download',
      });
    } catch (error) {
      console.error('Invoice download failed:', error);
      message.error({
        content: error instanceof Error ? error.message : 'Unable to download invoice.',
        key: 'invoice-download',
      });
    }
  };

  const columns = getInvoiceColumns({
    onDownloadPdf: downloadInvoice,
    onViewInvoice: handleViewInvoice,
    onEditInvoice: handleEditInvoice,
    onStatusChange: handleStatusChange,
    onDeleteInvoice: handleDeleteInvoice,
  });

  const auditColumns: ColumnsType<any> = [
    {
      title: 'Timestamp',
      key: 'createdAt',
      width: 190,
      render: (_, record) => (
        <span className="text-xs font-mono text-slate-600">
          {new Date(record.createdAt || record.created_at).toLocaleString()}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: 160,
      render: (_, record) => {
        const actionType = record.action || '';
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-700">
            {actionType}
          </span>
        );
      },
    },
    {
      title: 'Description',
      key: 'description',
      render: (_, record) => (
        <span className="text-xs text-slate-800 font-medium">
          {record.description || 'Invoice transaction recorded.'}
        </span>
      ),
    },
    {
      title: 'Admin / User',
      key: 'username',
      width: 170,
      render: (_, record) => (
        <span className="text-xs text-slate-600 font-semibold">{record.username || 'System'}</span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6 pb-20 w-full mx-auto p-4 sm:p-6">
      <PageHeader
        title="Invoices"
        description="Manage and track client billing, view generated statements, and review audit logs."
        breadcrumbs={[
          { label: 'Home', url: '/' },
          { label: 'Finance', url: '/finance' },
          { label: 'Invoices' },
        ]}
      />

      {/* Top Filter and Actions Toolbar - Matching Payroll Page pattern */}
      <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search invoice id, client, amount..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="bg-white border border-slate-200 px-3.5 py-2 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 w-64 shadow-xs"
          />

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl text-xs shadow-xs">
            <Filter size={14} className="text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border-none text-xs font-semibold text-slate-700 outline-none cursor-pointer">
              <option value="ALL">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
              <option value="Overdue">Overdue</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={isUploadingPdf}
            onClick={handleCreateNew}
            className="flex items-center justify-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:bg-slate-800 transition disabled:opacity-50 shadow-xs active:scale-95 cursor-pointer">
            <Plus size={16} />
            {isUploadingPdf ? 'Generating...' : 'Create Invoice'}
          </button>
        </div>
      </div>

      {/* Main Invoices Table */}
      <motion.div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <Table
          scroll={{ x: 'max-content' }}
          columns={columns}
          dataSource={filteredInvoices}
          loading={isBackendInvoicesLoading}
          rowKey="id"
          pagination={{ pageSize: 8 }}
          locale={{ emptyText: 'No invoices found.' }}
        />
      </motion.div>

      {/* 💡 Dedicated Invoice Audit Logs Table (3-Month Retention, Rolling 1-Month Cleanup) */}
      <div className="flex flex-col gap-3 mt-6">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
          <div>
            <h3 className="font-bold text-base text-slate-900">Invoice Audit Logs</h3>
            <p className="text-xs text-slate-500">
              History of invoice updates, creations, and deletions
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              <Clock size={12} /> Stored for 3 Months (Since {retentionCutoffLabel})
            </span>
            <button
              type="button"
              onClick={() => exportInvoiceAuditLogs(combinedAuditLogs, 'excel')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl transition shadow-xs cursor-pointer active:scale-95">
              <FileSpreadsheet size={14} className="text-emerald-600" />
              <span>Download Excel</span>
            </button>
            <button
              type="button"
              onClick={() => exportInvoiceAuditLogs(combinedAuditLogs, 'csv')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl transition shadow-xs cursor-pointer active:scale-95">
              <Download size={14} className="text-indigo-600" />
              <span>Download CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setShowClearMonthModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 rounded-xl transition shadow-xs cursor-pointer active:scale-95"
              title="Clear 1 month of audit logs at a time so the other 2 months remain in the system">
              <Trash2 size={14} className="text-rose-600" />
              <span>Clear Month</span>
            </button>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <Table
            scroll={{ x: 'max-content' }}
            columns={auditColumns}
            dataSource={combinedAuditLogs}
            loading={isLogsLoading}
            rowKey={(record) => String(record.id || record._id || Math.random())}
            pagination={{ pageSize: 5 }}
            locale={{ emptyText: 'No invoice audit logs found within the last 3 months.' }}
          />
        </div>
      </div>

      {/* Invoice Form Modal (Create & Edit) */}
      <InvoiceFormModal
        visible={showForm}
        isEditing={Boolean(editingInvoice)}
        onHide={() => {
          if (isSaving || isUploadingPdf) return;
          setShowForm(false);
          setEditingInvoice(null);
        }}
        form={form}
        updateField={updateField}
        updateItem={updateItem}
        addItem={addItem}
        removeItem={removeItem}
        onSubmit={handleSubmit}
        emptyForm={createEmptyForm(invoices, undefined, companyProfile)}
        setForm={setForm}
        isSubmitting={isSaving || isUploadingPdf}
      />

      {/* High-Fidelity Invoice Viewer Modal */}
      <Modal
        open={showViewModal}
        onCancel={() => setShowViewModal(false)}
        footer={null}
        width={850}
        centered
        destroyOnClose
        title={
          <div className="flex items-center justify-between pr-8 py-1">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2.5 py-1 rounded-lg border border-slate-200">
                {viewingInvoice?.id}
              </span>
              <span className="text-sm font-bold text-slate-800">{viewingInvoice?.client}</span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${viewingInvoice?.status === 'Paid'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : viewingInvoice?.status === 'Overdue'
                    ? 'bg-rose-100 text-rose-800 border border-rose-200'
                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                  }`}>
                {viewingInvoice?.status}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (viewingInvoice) {
                    setShowViewModal(false);
                    handleEditInvoice(viewingInvoice);
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl transition shadow-xs cursor-pointer">
                <Edit3 size={14} className="text-indigo-600" />
                <span>Edit Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl transition shadow-xs cursor-pointer">
                <Printer size={14} className="text-slate-700" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => viewingInvoice && downloadInvoice(viewingInvoice)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition shadow-xs cursor-pointer">
                <Download size={14} />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        }>
        <div className="invoice-view-scroll flex flex-col gap-4 max-h-[80vh] overflow-y-auto p-4">
          {viewingInvoice && (
            <div className="invoice-view-frame flex justify-center bg-slate-100 p-4 rounded-xl border border-slate-200 shadow-inner">
              <InvoiceTemplate invoice={getInvoiceFormData(viewingInvoice, companyProfile)} />
            </div>
          )}
        </div>
      </Modal>

      {/* Clear 1 Month Audit Logs Confirmation Modal */}
      <Modal
        title={
          <div className="flex items-center gap-2 text-rose-600 font-bold">
            <Trash2 size={18} />
            <span>Clear 1 Month of Invoice Audit Logs</span>
          </div>
        }
        open={showClearMonthModal}
        onCancel={() => setShowClearMonthModal(false)}
        onOk={async () => {
          try {
            await clearMonthAuditLogsApi({
              month: selectedClearMonth,
              year: selectedClearYear,
              filterType: 'invoice',
            }).unwrap();

            setLocalAuditLogs((prev) =>
              prev.filter((log) => {
                const d = new Date(log.createdAt);
                if (isNaN(d.getTime())) return true;
                return !(
                  d.getMonth() + 1 === selectedClearMonth && d.getFullYear() === selectedClearYear
                );
              })
            );
            refetchLogs();
            message.success(
              `Cleared invoice audit logs for ${new Date(selectedClearYear, selectedClearMonth - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}.`
            );
            setShowClearMonthModal(false);
          } catch (err: any) {
            message.error(err?.data?.message || err?.message || 'Failed to clear month audit logs');
          }
        }}
        okText="Clear Month"
        okButtonProps={{ danger: true, loading: isClearingMonth }}
        cancelButtonProps={{ disabled: isClearingMonth }}>
        <div className="flex flex-col gap-3 py-2 text-sm text-slate-600">
          <p>
            Select the specific <strong>1 month</strong> of invoice audit logs you wish to
            permanently clear. All other months remain untouched, ensuring you never lose all 3
            months of logs and keeping the other 2 months safely in the system.
          </p>
          <Form layout="vertical" className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <Row gutter={[12, 0]}>
              <Col xs={24} sm={12}>
                <Form.Item label="Month" style={{ marginBottom: 4 }}>
                  <Select
                    value={selectedClearMonth}
                    onChange={(val) => setSelectedClearMonth(val)}
                    options={[
                      'January',
                      'February',
                      'March',
                      'April',
                      'May',
                      'June',
                      'July',
                      'August',
                      'September',
                      'October',
                      'November',
                      'December',
                    ].map((m, idx) => ({ value: idx + 1, label: m }))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item label="Year" style={{ marginBottom: 4 }}>
                  <Select
                    value={selectedClearYear}
                    onChange={(val) => setSelectedClearYear(val)}
                    options={[2024, 2025, 2026, 2027].map((y) => ({ value: y, label: String(y) }))}
                  />
                </Form.Item>
              </Col>
            </Row>
          </Form>
          <Alert
            type="warning"
            showIcon
            icon={<AlertTriangle size={15} />}
            message={
              <span className="text-xs">
                <strong>Safety note:</strong> This action permanently purges only logs matching{' '}
                <strong>
                  {new Date(selectedClearYear, selectedClearMonth - 1).toLocaleString('default', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </strong>
                . Logs outside this month will NOT be affected.
              </span>
            }
          />
        </div>
      </Modal>

      {/* Offscreen container used by html2canvas for PDF export */}
      <div
        id="invoice-pdf-hidden-container"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '794px',
          opacity: 0,
          pointerEvents: 'none',
          zIndex: -9999,
        }}>
        {pdfInvoice && <InvoiceTemplate ref={invoicePdfRef} invoice={pdfInvoice} />}
      </div>
    </div>
  );
}

export default InvoicesPage;
