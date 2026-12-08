import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  FileText,
  Building2,
  User,
  IndianRupee,
  Plus,
  Trash2,
  AlertCircle,
  AlertTriangle,
  Phone,
  Search,
  CheckCircle2,
  UserPlus,
  RefreshCw,
  Package,
} from 'lucide-react';
import {
  Alert,
  Button,
  Card,
  Col,
  Collapse,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Tag,
  Typography,
  message,
} from 'antd';
import { PhoneInput } from '@/components/ui/composed/PhoneInput';
import {
  useGetVendorsQuery,
  useCreateVendorMutation,
  useLazyGetNextInvoiceNumberQuery,
  type Vendor,
} from '@/store/api/financeApiSlice';
import { useGetInventoryItemsQuery } from '@/store/api/inventorySlice';
import { useCompanyDefaults } from '@/hooks/useCompanyDefaults';
import type { InvoiceForm, InvoiceItem } from '../types/invoice.types';
import {
  formatInvoiceDatePrefix,
  parseInvoiceNumberSequence,
  sanitizeInvoiceNumberValue,
  validateInvoiceNumberFormat,
} from '../invoices/invoiceNumber';

const { Text, Title } = Typography;

interface InvoiceFormModalProps {
  visible: boolean;
  onHide: () => void;
  form: InvoiceForm;
  updateField: <K extends keyof InvoiceForm>(field: K, value: InvoiceForm[K]) => void;
  updateItem: (
    index: number,
    fieldOrUpdates: keyof InvoiceItem | Partial<InvoiceItem>,
    value?: string | number | undefined
  ) => void;
  addItem: () => void;
  removeItem: (index: number) => void;
  onSubmit: () => Promise<void> | void;
  emptyForm: InvoiceForm;
  setForm: React.Dispatch<React.SetStateAction<InvoiceForm>>;
  isSubmitting?: boolean;
  isEditing?: boolean;
}

interface SectionTitleProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  rightElement?: React.ReactNode;
}

const SectionTitle: React.FC<SectionTitleProps> = ({ icon, title, description, rightElement }) => (
  <div className="flex items-center justify-between pb-2 border-b border-gray-100 mb-3">
    <div className="flex items-center gap-2.5">
      <div className="p-2 bg-gray-100 text-gray-800 rounded-xl">{icon}</div>
      <div>
        <Title level={5} style={{ margin: 0, fontSize: 15 }}>
          {title}
        </Title>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {description}
        </Text>
      </div>
    </div>
    {rightElement}
  </div>
);

const GST_RATE_OPTIONS = [
  { value: 0, label: '0% (Nil / Exempt)' },
  { value: 5, label: '5% (Concessional)' },
  { value: 12, label: '12% (Standard Lower)' },
  { value: 18, label: '18% (Standard Services Default)' },
  { value: 28, label: '28% (Luxury / Higher)' },
];

const PAYMENT_STATUS_OPTIONS = [
  { value: 'Pending', label: 'Pending' },
  { value: 'Paid', label: 'Paid' },
  { value: 'Overdue', label: 'Overdue' },
];

const VENDOR_CATEGORY_OPTIONS = [
  { value: 'Stationary', label: 'Stationary' },
  { value: 'Electrical', label: 'Electrical' },
  { value: 'Electronics', label: 'Electronics' },
  { value: 'Foods&Beverages', label: 'Foods & Beverages' },
  { value: 'Networking', label: 'Networking' },
  { value: 'Others', label: 'Others / General' },
];

const VENDOR_TYPE_OPTIONS = [
  { value: 'Company', label: 'Company' },
  { value: 'Contract', label: 'Contract' },
  { value: 'Freelance', label: 'Freelance' },
];

export const InvoiceFormModal: React.FC<InvoiceFormModalProps> = ({
  visible,
  onHide,
  form,
  updateField,
  updateItem,
  addItem,
  removeItem,
  onSubmit,
  emptyForm,
  setForm,
  isSubmitting = false,
  isEditing = false,
}) => {
  const { invoiceCompanyDefaults } = useCompanyDefaults();
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Vendor autofill & creation states
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSavingVendor, setIsSavingVendor] = useState(false);
  const [showExtraVendorDetails, setShowExtraVendorDetails] = useState(false);
  const [newVendorCategory, setNewVendorCategory] = useState('Others');
  const [newVendorType, setNewVendorType] = useState('Company');
  const [newVendorEmail, setNewVendorEmail] = useState('');
  const [matchedVendor, setMatchedVendor] = useState<Vendor | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);

  // RTK Query hooks for vendors & inventory
  const { data: vendorsList = [], refetch: refetchVendors } = useGetVendorsQuery();
  const [createVendorApi] = useCreateVendorMutation();
  const [fetchNextInvoiceNumber, { isFetching: isFetchingNumber }] =
    useLazyGetNextInvoiceNumberQuery();

  const { data: inventoryData } = useGetInventoryItemsQuery({ limit: 100 });
  const inventoryItems = inventoryData?.items || [];

  const addInventoryItem = () => {
    const firstAvailable =
      inventoryItems.find((it) => Number(it.quantity) > 0) || inventoryItems[0];
    if (firstAvailable) {
      setForm((prev: InvoiceForm) => ({
        ...prev,
        items: [
          ...prev.items,
          {
            description: firstAvailable.name,
            quantity: 1,
            rate: Number(firstAvailable.purchase_cost) || 0,
            inventory_item_id: firstAvailable.id,
            asset_id: firstAvailable.asset_id,
            available_stock: Number(firstAvailable.quantity),
          },
        ],
      }));
    } else {
      addItem();
    }
  };

  const syncInvoiceNumberFromDB = async (targetDate?: string) => {
    if (isEditing) return;
    const dateToQuery = targetDate || form.invoiceDate || new Date().toISOString().slice(0, 10);
    try {
      const res = await fetchNextInvoiceNumber({ date: dateToQuery }).unwrap();
      if (res && res.nextInvoiceNumber) {
        updateField('invoiceNumber', sanitizeInvoiceNumberValue(res.nextInvoiceNumber, dateToQuery));
      }
    } catch (err: unknown) {
      const apiMsg =
        err && typeof err === 'object' && 'data' in err
          ? (err as { data?: { message?: string } }).data?.message
          : undefined;
      if (apiMsg && apiMsg.includes('ZZZ099')) {
        message.error(apiMsg);
        return;
      }
      const prefix = formatInvoiceDatePrefix(dateToQuery);
      const parsedCurrent = parseInvoiceNumberSequence(form.invoiceNumber);
      const suffix = parsedCurrent
        ? `${parsedCurrent.letters}${String(parsedCurrent.num).padStart(3, '0')}`
        : 'A001';
      updateField('invoiceNumber', `${prefix}${suffix}`);
    }
  };

  useEffect(() => {
    if (visible && !isEditing) {
      if (
        !form.invoiceNumber ||
        !parseInvoiceNumberSequence(form.invoiceNumber) ||
        form.invoiceNumber.length > 15
      ) {
        syncInvoiceNumberFromDB(form.invoiceDate);
      }
    }
  }, [visible, isEditing]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredVendors = useMemo(() => {
    if (!form.billToName || !form.billToName.trim()) return vendorsList;
    const term = form.billToName.toLowerCase().trim();
    return vendorsList.filter((v: Vendor) => {
      const name = (v.vendor_name || v.name || '').toLowerCase();
      const phone = (v.vendor_phoneNo || v.vendor_phone_no || v.phone || '').toLowerCase();
      const gstin = (v.vendor_gstin || v.gstin || '').toLowerCase();
      return name.includes(term) || phone.includes(term) || gstin.includes(term);
    });
  }, [vendorsList, form.billToName]);

  const exactVendorMatch = useMemo(() => {
    if (!form.billToName || !form.billToName.trim()) return null;
    const term = form.billToName.toLowerCase().trim();
    return vendorsList.find(
      (v: Vendor) => (v.vendor_name || v.name || '').toLowerCase().trim() === term
    );
  }, [vendorsList, form.billToName]);

  const handleSelectVendor = (vendor: Vendor) => {
    updateField('billToName', vendor.vendor_name || vendor.name || '');
    updateField(
      'billToPhone',
      vendor.vendor_phoneNo || vendor.vendor_phone_no || vendor.phone || ''
    );
    if (vendor.vendor_address || vendor.address) {
      updateField('billToAddress', vendor.vendor_address || vendor.address || '');
    }
    if (vendor.vendor_city || vendor.city) {
      updateField('billToCity', vendor.vendor_city || vendor.city || '');
    }
    if (vendor.vendor_state || vendor.state) {
      updateField('billToState', vendor.vendor_state || vendor.state || '');
    }
    if (vendor.vendor_pincode || vendor.pincode) {
      updateField('billToPincode', vendor.vendor_pincode || vendor.pincode || '');
    }
    if (vendor.vendor_gstin || vendor.gstin) {
      updateField('billToGSTIN', vendor.vendor_gstin || vendor.gstin || '');
    }
    setMatchedVendor(vendor);
    setIsDropdownOpen(false);
    setShowExtraVendorDetails(false);
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.billToName;
      delete copy.billToPhone;
      return copy;
    });
    message.success({
      content: `Autofilled details from database for "${vendor.vendor_name || vendor.name}"`,
      key: 'vendor-autofill',
    });
  };

  const handleCreateNewVendor = async (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    const vendorName = (form.billToName || '').trim();
    const vendorPhone = (form.billToPhone || '').trim();

    if (!vendorName) {
      setErrors((prev) => ({ ...prev, billToName: 'Vendor name is required.' }));
      message.error('Please enter a vendor name to save.');
      return;
    }

    if (!vendorPhone) {
      setErrors((prev) => ({ ...prev, billToPhone: 'Vendor phone number is required.' }));
      message.error('Please enter a phone number for the vendor before saving.');
      return;
    }

    try {
      setIsSavingVendor(true);
      const res = await createVendorApi({
        vendor_name: vendorName,
        vendor_phoneNo: vendorPhone,
        vendor_address: form.billToAddress || null,
        vendor_city: form.billToCity || null,
        vendor_state: form.billToState || null,
        vendor_pincode: form.billToPincode || null,
        vendor_gstin: form.billToGSTIN || null,
        vendor_email: newVendorEmail.trim() || null,
        vendor_category: newVendorCategory || 'Others',
        vendor_type: newVendorType || 'Company',
      }).unwrap();

      const createdVendor = res?.data || res;
      setMatchedVendor(createdVendor);
      setIsDropdownOpen(false);
      setShowExtraVendorDetails(false);
      await refetchVendors();
      message.success({
        content: `New vendor "${vendorName}" created and saved to database successfully!`,
        key: 'vendor-create-success',
      });
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string }; message?: string };
      message.error({
        content: apiErr?.data?.message || apiErr?.message || 'Failed to create vendor in database.',
        key: 'vendor-create-error',
      });
    } finally {
      setIsSavingVendor(false);
    }
  };

  const safeItems = Array.isArray(form?.items) ? form.items : [];
  const subTotal = safeItems.reduce(
    (sum, item) => sum + Number(item.quantity || 0) * Number(item.rate || 0),
    0
  );
  const gstAmount = (subTotal * Number(form?.gstRate || 0)) / 100;
  const total = subTotal + gstAmount;

  const hasStockError =
    !isEditing &&
    safeItems.some(
      (item) =>
        (item.inventory_item_id || item.asset_id) &&
        item.available_stock !== undefined &&
        item.available_stock !== null &&
        Number(item.quantity || 0) > Number(item.available_stock)
    );

  const handleFormSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const newErrors: Record<string, string> = {};

    const invoiceNumberError = validateInvoiceNumberFormat(form.invoiceNumber, isEditing);
    if (invoiceNumberError) {
      newErrors.invoiceNumber = invoiceNumberError;
    }
    if (!form.billToName?.trim()) {
      newErrors.billToName = 'Vendor or customer name is required.';
    }
    if (!form.billToPhone?.trim()) {
      newErrors.billToPhone = 'Vendor phone number is required.';
    }

    if (safeItems.length === 0) {
      newErrors.items = 'Please add at least one line item.';
    } else {
      const hasInvalidItem = safeItems.some(
        (item) => !item.description?.trim() || Number(item.quantity || 0) <= 0
      );
      if (hasInvalidItem) {
        newErrors.items =
          'Please ensure all items have a description and quantity greater than zero.';
      } else if (!isEditing) {
        for (const item of safeItems) {
          if (
            (item.inventory_item_id || item.asset_id) &&
            item.available_stock !== undefined &&
            item.available_stock !== null
          ) {
            const requestedQty = Number(item.quantity || 0);
            const stockQty = Number(item.available_stock);
            if (requestedQty > stockQty) {
              newErrors.items = `Insufficient stock for "${item.description}". Only ${stockQty} available in inventory, but ${requestedQty} requested. Please adjust quantity before creating invoice.`;
              message.error({
                content: `Insufficient stock for "${item.description}". Only ${stockQty} available in inventory (requested: ${requestedQty})!`,
                key: 'stock-error',
                duration: 5,
              });
              break;
            }
          }
        }
      }
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      onSubmit();
    }
  };

  const handleClose = () => {
    if (isSubmitting) return;
    setErrors({});
    setIsDropdownOpen(false);
    setShowExtraVendorDetails(false);
    setMatchedVendor(null);
    onHide();
    setForm(emptyForm);
  };

  const inventorySelectOptions = useMemo(
    () => [
      { value: 0, label: 'Custom Deliverable / Service (No Inventory Link)' },
      ...inventoryItems.map((inv) => ({
        value: inv.id,
        label: `${inv.name} (${inv.asset_id}) — Stock: ${inv.quantity} — ₹${Number(
          inv.purchase_cost || 0
        ).toLocaleString('en-IN')}`,
      })),
    ],
    [inventoryItems]
  );

  return (
    <Modal
      open={visible}
      onCancel={handleClose}
      width={1040}
      centered
      maskClosable={!isSubmitting}
      destroyOnHidden={false}
      styles={{
        body: { maxHeight: '72vh', overflowY: 'auto', paddingTop: 12, paddingRight: 6 },
      }}
      title={
        <div className="flex items-center gap-3 pr-6">
          <div className="w-10 h-10 rounded-xl bg-black text-white flex items-center justify-center shrink-0">
            <FileText size={18} />
          </div>
          <div>
            <Space size={8} wrap>
              <span className="text-lg font-bold text-gray-900">
                {isEditing ? 'Edit Tax Invoice' : 'Create Tax Invoice'}
              </span>
              <Tag className="font-mono font-semibold">{form.invoiceNumber || 'NEW'}</Tag>
              {isEditing && <Tag color="blue">Editing Mode</Tag>}
            </Space>
            <div className="text-xs font-normal text-gray-500">
              {isEditing
                ? 'Update billing information, items, notes, or payment status.'
                : 'Enter billing information, items, and tax breakdown.'}
            </div>
          </div>
        </div>
      }
      footer={
        <div className="flex justify-end gap-2 pt-2">
          <Button size="large" disabled={isSubmitting} onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="primary"
            size="large"
            danger={hasStockError}
            loading={isSubmitting}
            disabled={isSubmitting || hasStockError}
            onClick={() => handleFormSubmit()}
            style={!hasStockError ? { backgroundColor: '#111827', borderColor: '#111827' } : undefined}>
            {hasStockError
              ? 'Insufficient Stock (Cannot Create)'
              : isSubmitting
                ? isEditing
                  ? 'Updating Invoice...'
                  : 'Creating Invoice...'
                : isEditing
                  ? 'Update Invoice'
                  : 'Create Invoice'}
          </Button>
        </div>
      }>
      <Form layout="vertical" component="form" onFinish={() => handleFormSubmit()}>
        <div className="space-y-6">
          {Object.keys(errors).length > 0 && (
            <Alert
              type="error"
              showIcon
              icon={<AlertCircle size={18} />}
              message="Please fill all required fields and check line items."
            />
          )}

          {/* Section 1: Invoice Specifications */}
          <section>
            <SectionTitle
              icon={<FileText size={18} />}
              title="Invoice Specifications"
              description="Basic numbers, timeline, and jurisdiction."
            />

            <Row gutter={[16, 4]}>
              <Col xs={24} sm={12} md={6}>
                <Form.Item
                  label={
                    <div className="flex items-center justify-between w-full gap-2">
                      <span>Invoice Number</span>
                      {!isEditing && (
                        <Button
                          type="link"
                          size="small"
                          loading={isFetchingNumber}
                          icon={!isFetchingNumber ? <RefreshCw size={11} /> : undefined}
                          onClick={() => syncInvoiceNumberFromDB()}
                          style={{ padding: 0, height: 'auto', fontSize: 11 }}>
                          {isFetchingNumber ? 'Syncing...' : 'Sync DB'}
                        </Button>
                      )}
                    </div>
                  }
                  required
                  validateStatus={errors.invoiceNumber ? 'error' : ''}
                  help={
                    errors.invoiceNumber ||
                    (isEditing
                      ? 'Invoice ID is locked during editing'
                      : 'Format: INV<YY><MM><A-ZZZ><001-099>')
                  }>
                  <Input
                    value={form.invoiceNumber}
                    onChange={(e) => updateField('invoiceNumber', e.target.value.toUpperCase())}
                    disabled={isEditing}
                    placeholder="e.g. INV2612A001"
                    className="font-mono"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12} md={6}>
                <Form.Item label="Invoice Date" required>
                  <Input
                    type="date"
                    value={form.invoiceDate}
                    onChange={(e) => {
                      const newDate = e.target.value;
                      updateField('invoiceDate', newDate);
                      if (!isEditing && newDate) {
                        syncInvoiceNumberFromDB(newDate);
                      }
                    }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12} md={6}>
                <Form.Item label="Due Date">
                  <Input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => updateField('dueDate', e.target.value)}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12} md={6}>
                <Form.Item label="Place of Supply">
                  <Input
                    value={form.placeOfSupply}
                    onChange={(e) => updateField('placeOfSupply', e.target.value)}
                    placeholder="e.g. Madhya Pradesh"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12} md={6}>
                <Form.Item label="GST Rate (%)">
                  <Select
                    value={Number(form.gstRate)}
                    onChange={(val) => updateField('gstRate', Number(val))}
                    options={GST_RATE_OPTIONS}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12} md={6}>
                <Form.Item label="Payment Status">
                  <Select
                    value={form.status || 'Pending'}
                    onChange={(val) => updateField('status', val)}
                    options={PAYMENT_STATUS_OPTIONS}
                  />
                </Form.Item>
              </Col>
            </Row>
          </section>

          {/* Section 2: Bill To (Vendor / Customer Details) */}
          <section>
            <SectionTitle
              icon={<User size={18} />}
              title="Vendor / Customer Details (Bill To)"
              description="Recipient company or vendor receiving the invoice."
              rightElement={
                exactVendorMatch || matchedVendor ? (
                  <Tag icon={<CheckCircle2 size={12} className="inline mr-1" />} color="success">
                    Database Vendor Linked
                  </Tag>
                ) : form.billToName?.trim() ? (
                  <Button
                    size="small"
                    type="primary"
                    ghost
                    icon={<UserPlus size={13} />}
                    onClick={() => setShowExtraVendorDetails((prev) => !prev)}>
                    New Vendor
                  </Button>
                ) : null
              }
            />

            <Row gutter={[16, 4]}>
              <Col xs={24} md={16}>
                <div ref={dropdownRef} className="relative">
                  <Form.Item
                    label="Vendor / Customer Name"
                    required
                    validateStatus={errors.billToName ? 'error' : ''}
                    help={errors.billToName}>
                    <Input
                      prefix={<Search size={14} className="text-gray-400" />}
                      value={form.billToName}
                      onChange={(e) => {
                        updateField('billToName', e.target.value);
                        setIsDropdownOpen(true);
                        setMatchedVendor(null);
                      }}
                      onFocus={() => setIsDropdownOpen(true)}
                      placeholder="e.g. Acme Corporation Pvt Ltd (type to search database)"
                    />
                  </Form.Item>

                  {isDropdownOpen && (
                    <div className="absolute left-0 right-0 top-[62px] z-[1050] max-h-72 overflow-y-auto bg-white rounded-xl shadow-xl border border-gray-200 p-2 space-y-1">
                      {filteredVendors.length > 0 ? (
                        <>
                          <div className="flex items-center justify-between px-3 py-1 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                            <span className="flex items-center gap-1.5">
                              <Search size={12} /> Database Vendors ({filteredVendors.length})
                            </span>
                            <span className="text-[10px] font-normal">Click to autofill</span>
                          </div>
                          {filteredVendors.map((v: Vendor) => (
                            <button
                              key={v.vendor_id || v.id}
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => handleSelectVendor(v)}
                              className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 flex items-start justify-between gap-3 transition group">
                              <div>
                                <div className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                                  <span>{v.vendor_name || v.name}</span>
                                  <Tag>{v.vendor_type || 'Company'}</Tag>
                                </div>
                                <div className="text-xs text-gray-500 flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                                  {(v.vendor_phoneNo || v.vendor_phone_no || v.phone) && (
                                    <span className="flex items-center gap-1 text-gray-700">
                                      <Phone size={11} className="text-gray-400" />
                                      {v.vendor_phoneNo || v.vendor_phone_no || v.phone}
                                    </span>
                                  )}
                                  {(v.vendor_city || v.city) && <span>{v.vendor_city || v.city}</span>}
                                  {(v.vendor_gstin || v.gstin) && (
                                    <span className="font-mono text-[11px]">
                                      GST: {v.vendor_gstin || v.gstin}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <Tag color="geekblue">Autofill</Tag>
                            </button>
                          ))}
                        </>
                      ) : (
                        <div className="px-4 py-3 text-xs text-gray-500 text-center">
                          No registered vendor matching &quot;{form.billToName}&quot;
                        </div>
                      )}

                      {!exactVendorMatch && form.billToName?.trim() && (
                        <div className="pt-1 mt-1 border-t border-gray-100">
                          <Button
                            block
                            type="dashed"
                            icon={<UserPlus size={14} />}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setIsDropdownOpen(false);
                              setShowExtraVendorDetails(true);
                            }}>
                            Create new vendor &quot;{form.billToName}&quot; in database
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </Col>

              <Col xs={24} md={8}>
                <Form.Item
                  validateStatus={errors.billToPhone ? 'error' : ''}
                  help={errors.billToPhone}
                  style={{ marginBottom: 12 }}>
                  <PhoneInput
                    label="Vendor Phone Number"
                    value={form.billToPhone || ''}
                    onChange={(val) => updateField('billToPhone', val)}
                    required
                    className="rounded-lg"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={8}>
                <Form.Item label="Vendor / Client GSTIN (Optional)">
                  <Input
                    value={form.billToGSTIN}
                    onChange={(e) => updateField('billToGSTIN', e.target.value.toUpperCase())}
                    placeholder="e.g. 23AAAAA0000A1Z5"
                    className="font-mono"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={16}>
                <Form.Item label="Billing Address">
                  <Input
                    value={form.billToAddress}
                    onChange={(e) => updateField('billToAddress', e.target.value)}
                    placeholder="Office suite, building, street"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12} md={6}>
                <Form.Item label="City">
                  <Input
                    value={form.billToCity}
                    onChange={(e) => updateField('billToCity', e.target.value)}
                    placeholder="e.g. Bhopal"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12} md={6}>
                <Form.Item label="State">
                  <Input
                    value={form.billToState}
                    onChange={(e) => updateField('billToState', e.target.value)}
                    placeholder="e.g. Madhya Pradesh"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12} md={6}>
                <Form.Item label="Pincode">
                  <Input
                    value={form.billToPincode}
                    onChange={(e) => updateField('billToPincode', e.target.value)}
                    placeholder="e.g. 462001"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12} md={6}>
                <Form.Item label="Country">
                  <Input
                    value={form.billToCountry}
                    onChange={(e) => updateField('billToCountry', e.target.value)}
                    placeholder="India"
                  />
                </Form.Item>
              </Col>
            </Row>

            {form.billToName?.trim() && !exactVendorMatch && (
              <Card
                size="small"
                style={{
                  background: '#EFF6FF',
                  borderColor: '#BFDBFE',
                  borderRadius: 12,
                  marginTop: 4,
                }}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <UserPlus size={16} />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-900">
                        Save &quot;{form.billToName}&quot; to Vendor Database?
                      </div>
                      <div className="text-[11px] text-gray-600">
                        Store this vendor so phone number, GSTIN, and address autofill next time.
                      </div>
                    </div>
                  </div>
                  <Space>
                    <Button
                      size="small"
                      onClick={() => setShowExtraVendorDetails((prev) => !prev)}>
                      {showExtraVendorDetails ? 'Fewer Fields' : 'More Fields'}
                    </Button>
                    <Button
                      type="primary"
                      size="small"
                      loading={isSavingVendor}
                      icon={<Plus size={13} />}
                      onClick={handleCreateNewVendor}>
                      Save Vendor to Database
                    </Button>
                  </Space>
                </div>

                {showExtraVendorDetails && (
                  <Row gutter={[12, 4]} className="mt-3 pt-3 border-t border-blue-200/60">
                    <Col xs={24} sm={8}>
                      <Form.Item label="Vendor Email (Optional)" style={{ marginBottom: 4 }}>
                        <Input
                          size="small"
                          type="email"
                          value={newVendorEmail}
                          onChange={(e) => setNewVendorEmail(e.target.value)}
                          placeholder="contact@vendor.com"
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={8}>
                      <Form.Item label="Vendor Category" style={{ marginBottom: 4 }}>
                        <Select
                          size="small"
                          value={newVendorCategory}
                          onChange={(val) => setNewVendorCategory(val)}
                          options={VENDOR_CATEGORY_OPTIONS}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={8}>
                      <Form.Item label="Vendor Type" style={{ marginBottom: 4 }}>
                        <Select
                          size="small"
                          value={newVendorType}
                          onChange={(val) => setNewVendorType(val)}
                          options={VENDOR_TYPE_OPTIONS}
                        />
                      </Form.Item>
                    </Col>
                  </Row>
                )}
              </Card>
            )}
          </section>

          {/* Section 3: Issuer Business Details */}
          <section>
            <SectionTitle
              icon={<Building2 size={18} />}
              title="Issuer Business Details"
              description="Organization issuing this tax invoice."
            />

            <Collapse
              size="small"
              items={[
                {
                  key: 'issuer',
                  label: (
                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-700">
                      <span>
                        <strong>Company:</strong>{' '}
                        {form.companyName || invoiceCompanyDefaults.companyName}
                      </span>
                      <span>•</span>
                      <span>
                        <strong>GSTIN:</strong>{' '}
                        {form.companyGSTIN || invoiceCompanyDefaults.companyGSTIN}
                      </span>
                      <span>•</span>
                      <span>
                        <strong>Address:</strong>{' '}
                        {form.companyCity || invoiceCompanyDefaults.companyCity},{' '}
                        {form.companyState || invoiceCompanyDefaults.companyState}
                      </span>
                    </div>
                  ),
                  children: (
                    <Row gutter={[16, 4]}>
                      <Col xs={24} md={8}>
                        <Form.Item label="Company Name">
                          <Input
                            value={form.companyName}
                            onChange={(e) => updateField('companyName', e.target.value)}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={8}>
                        <Form.Item label="Contact Person">
                          <Input
                            value={form.companyContact}
                            onChange={(e) => updateField('companyContact', e.target.value)}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={8}>
                        <Form.Item label="Company GSTIN">
                          <Input
                            value={form.companyGSTIN}
                            onChange={(e) => updateField('companyGSTIN', e.target.value)}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={16}>
                        <Form.Item label="Company Address">
                          <Input
                            value={form.companyAddress}
                            onChange={(e) => updateField('companyAddress', e.target.value)}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={8}>
                        <Form.Item label="City">
                          <Input
                            value={form.companyCity}
                            onChange={(e) => updateField('companyCity', e.target.value)}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={8}>
                        <Form.Item label="State">
                          <Input
                            value={form.companyState}
                            onChange={(e) => updateField('companyState', e.target.value)}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={8}>
                        <Form.Item label="Pincode">
                          <Input
                            value={form.companyPincode}
                            onChange={(e) => updateField('companyPincode', e.target.value)}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={8}>
                        <Form.Item label="Country">
                          <Input
                            value={form.companyCountry}
                            onChange={(e) => updateField('companyCountry', e.target.value)}
                          />
                        </Form.Item>
                      </Col>
                    </Row>
                  ),
                },
              ]}
            />
          </section>

          {/* Section 4: Invoice Line Items */}
          <section>
            <SectionTitle
              icon={<IndianRupee size={18} />}
              title="Invoice Line Items"
              description="Add deliverables, professional services, or products."
            />

            {errors.items && (
              <Alert type="error" showIcon message={errors.items} className="mb-3" />
            )}

            <Card
              size="small"
              style={{ borderRadius: 12, background: '#F9FAFB' }}
              title={
                <span className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                  <IndianRupee size={16} className="text-emerald-600" /> Billed Items
                </span>
              }
              extra={
                <Space size={8} wrap>
                  <Button
                    size="small"
                    icon={<Package size={13} />}
                    onClick={addInventoryItem}>
                    Add from Inventory
                  </Button>
                  <Button size="small" icon={<Plus size={13} />} onClick={addItem}>
                    Add Custom Item
                  </Button>
                </Space>
              }>
              <div className="space-y-3">
                {safeItems.map((item, idx) => {
                  const lineTotal = Number(item.quantity || 0) * Number(item.rate || 0);
                  const isLinkedToInventory = Boolean(item.inventory_item_id || item.asset_id);
                  const isInsufficient =
                    isLinkedToInventory &&
                    item.available_stock !== undefined &&
                    Number(item.quantity || 0) > Number(item.available_stock);

                  return (
                    <Card
                      key={idx}
                      size="small"
                      style={{
                        borderRadius: 10,
                        borderColor: isInsufficient ? '#FCA5A5' : '#E5E7EB',
                        background: isInsufficient ? '#FEF2F2' : '#FFFFFF',
                      }}>
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-gray-100">
                        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                          <Text type="secondary" className="text-xs flex items-center gap-1 shrink-0">
                            <Package size={13} className="text-indigo-600" /> Source:
                          </Text>
                          <Select
                            size="small"
                            showSearch
                            optionFilterProp="label"
                            style={{ width: '100%', maxWidth: 420 }}
                            value={item.inventory_item_id || 0}
                            options={inventorySelectOptions}
                            onChange={(selectedId) => {
                              if (!selectedId) {
                                updateItem(idx, {
                                  inventory_item_id: undefined,
                                  asset_id: undefined,
                                  available_stock: undefined,
                                });
                                return;
                              }
                              const inv = inventoryItems.find((it) => it.id === selectedId);
                              if (inv) {
                                updateItem(idx, {
                                  description: inv.name,
                                  rate: Number(inv.purchase_cost) || 0,
                                  inventory_item_id: inv.id,
                                  asset_id: inv.asset_id,
                                  available_stock: Number(inv.quantity),
                                  quantity:
                                    item.quantity && Number(item.quantity) > 0
                                      ? Number(item.quantity)
                                      : 1,
                                });
                              }
                            }}
                          />
                        </div>

                        {isLinkedToInventory && (
                          <Space size={6} className="shrink-0">
                            {isInsufficient ? (
                              <Tag color="error" icon={<AlertCircle size={11} className="inline mr-1" />}>
                                Insufficient Stock! Only {item.available_stock} available
                              </Tag>
                            ) : (
                              <Tag
                                color="success"
                                icon={<CheckCircle2 size={11} className="inline mr-1" />}>
                                In Stock ({item.available_stock} available)
                              </Tag>
                            )}
                            <Button
                              type="link"
                              size="small"
                              onClick={() =>
                                updateItem(idx, {
                                  inventory_item_id: undefined,
                                  asset_id: undefined,
                                  available_stock: undefined,
                                })
                              }
                              style={{ padding: 0, height: 'auto', fontSize: 11 }}>
                              Unlink
                            </Button>
                          </Space>
                        )}
                      </div>

                      <Row gutter={[8, 8]} align="middle">
                        <Col xs={24} sm={12} md={12}>
                          <Input
                            placeholder="Item Description / Deliverable / Service"
                            value={item.description}
                            onChange={(e) => updateItem(idx, 'description', e.target.value)}
                          />
                        </Col>
                        <Col xs={8} sm={4} md={3}>
                          <InputNumber
                            min={1}
                            style={{ width: '100%' }}
                            status={isInsufficient ? 'error' : undefined}
                            placeholder="Qty"
                            value={item.quantity}
                            onChange={(val) => updateItem(idx, 'quantity', Number(val || 0))}
                          />
                        </Col>
                        <Col xs={10} sm={4} md={5}>
                          <InputNumber
                            min={0}
                            prefix="₹"
                            style={{ width: '100%' }}
                            placeholder="Rate"
                            value={item.rate}
                            onChange={(val) => updateItem(idx, 'rate', Number(val || 0))}
                          />
                        </Col>
                        <Col xs={6} sm={4} md={4}>
                          <div className="flex items-center justify-end gap-1">
                            <span className="font-mono font-bold text-xs text-gray-900">
                              ₹{lineTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </span>
                            {safeItems.length > 1 && (
                              <Button
                                type="text"
                                danger
                                size="small"
                                icon={<Trash2 size={15} />}
                                onClick={() => removeItem(idx)}
                              />
                            )}
                          </div>
                        </Col>
                      </Row>

                      {isInsufficient && (
                        <Alert
                          type="error"
                          showIcon
                          icon={<AlertTriangle size={14} />}
                          className="mt-2"
                          message={
                            <span className="text-xs">
                              Inventory stock is insufficient! Available:{' '}
                              <strong>{item.available_stock}</strong> unit(s), requested:{' '}
                              <strong>{item.quantity}</strong>.
                            </span>
                          }
                        />
                      )}
                    </Card>
                  );
                })}
              </div>

              <Divider style={{ margin: '12px 0' }} />
              <div className="flex justify-between font-bold text-xs text-gray-900">
                <span>Subtotal (Excl. Tax)</span>
                <span className="font-mono">
                  ₹{subTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </Card>
          </section>

          {/* Section 5: Calculation Summary & Notes */}
          <Row gutter={[16, 16]}>
            <Col xs={24} md={12}>
              <SectionTitle
                icon={<FileText size={18} />}
                title="Notes & Payment Terms"
                description="Optional terms displayed on the invoice."
              />
              <Input.TextArea
                rows={4}
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="e.g. Thank you for your business. Payment is due within 15 days."
              />
            </Col>

            <Col xs={24} md={12}>
              <Card
                size="small"
                style={{ borderRadius: 12, background: '#F9FAFB', height: '100%' }}>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center text-gray-600">
                    <span>Sub Total (Taxable Value)</span>
                    <span className="font-mono font-semibold text-gray-900">
                      ₹{subTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-gray-600">
                    <span>GST ({form.gstRate}%)</span>
                    <span className="font-mono font-semibold text-gray-900">
                      ₹{gstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                <Divider style={{ margin: '12px 0' }} />

                <div className="flex justify-between items-baseline">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500 block">
                      Total Amount Due
                    </span>
                    <span className="text-[11px] text-gray-400">
                      Includes all applicable taxes
                    </span>
                  </div>
                  <span className="text-2xl font-black font-mono text-gray-900">
                    ₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </Card>
            </Col>
          </Row>

          {/* Net Amount Banner */}
          <div className="p-4 rounded-xl bg-gray-900 text-white flex justify-between items-center">
            <div>
              <p className="text-xs text-gray-400 font-medium m-0">Total Invoice Amount</p>
              <p className="text-xl font-bold font-mono mt-0.5 m-0">
                ₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>
      </Form>
    </Modal>
  );
};
