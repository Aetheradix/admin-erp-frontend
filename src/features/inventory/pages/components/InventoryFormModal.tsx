import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Switch,
  Tag as AntTag,
} from 'antd';
import { useUploadImageMutation } from '@/app/store/api/uploadSlice';
import { resolveImageUrl } from '@/utils/imageUrl';
import { StorageDestinationSelector } from '@/shared/components/ui/composed/StorageDestinationSelector';
import { showToast } from '@/shared/components/ui/composed/Toast.utils';
import { WORLD_CURRENCIES, getCurrencySymbol, formatPriceWithCurrency } from '@/shared/utils/currency';
import {
  Sparkles,
  UploadCloud,
  RefreshCw,
  Layers,
  CheckCircle2,
  Image as ImageIcon,
  Trash2,
  Tag,
  Cpu,
  FileText,
} from 'lucide-react';
import type {
  InventoryItem,
  InventoryCondition,
  InventoryStatus,
  InventoryClassification,
} from '@/types/inventory';

const CURRENCY_SELECT_OPTIONS = WORLD_CURRENCIES.map((c) => ({
  label: `${c.code} (${c.symbol}) - ${c.name.split(' - ')[1] || c.name}`,
  value: c.code,
}));

interface InventoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Partial<InventoryItem>) => Promise<void>;
  initialData?: InventoryItem | null;
  defaultItemType?: InventoryClassification;
  isLoading?: boolean;
}

const ITEM_TYPE_OPTIONS: Array<{ label: string; value: InventoryClassification }> = [
  { label: 'Asset (Fixed / Assigned Item)', value: 'asset' },
  { label: 'Stock (Consumable / Bulk Supply)', value: 'stock' },
  { label: 'Booking Resource (Reservable Asset)', value: 'booking_resource' },
];

const CATEGORY_OPTIONS = [
  { label: 'Laptops', value: 'Laptops' },
  { label: 'Monitors', value: 'Monitors' },
  { label: 'Meeting Rooms', value: 'Meeting Rooms' },
  { label: 'Vehicles', value: 'Vehicles' },
  { label: 'Office Furniture', value: 'Office Furniture' },
  { label: 'Equipment', value: 'Equipment' },
  { label: 'Electronics & Audio', value: 'Electronics & Audio' },
  { label: 'Other Resources', value: 'Other' },
];

const CONDITION_OPTIONS: Array<{ label: string; value: InventoryCondition }> = [
  { label: 'New (Pristine Condition)', value: 'New' },
  { label: 'Good (Minor Cosmetic Wear)', value: 'Good' },
  { label: 'Fair (Functional with Wear)', value: 'Fair' },
  { label: 'Poor (Requires Service)', value: 'Poor' },
];

const STATUS_OPTIONS: Array<{ label: string; value: InventoryStatus }> = [
  { label: 'Available', value: 'Available' },
  { label: 'Booked', value: 'Booked' },
  { label: 'Assigned', value: 'Assigned' },
  { label: 'Under Maintenance', value: 'Under Maintenance' },
  { label: 'Retired', value: 'Retired' },
];

export const InventoryFormModal: React.FC<InventoryFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  defaultItemType = 'asset',
  isLoading = false,
}) => {
  const [form] = Form.useForm<Partial<InventoryItem>>();
  const [uploadImage, { isLoading: isUploading }] = useUploadImageMutation();
  const [previewUrl, setPreviewUrl] = useState('');
  const [prevSyncKey, setPrevSyncKey] = useState<string>('');

  const watchedCurrency = Form.useWatch('currency', form) || 'INR';
  const watchedPurchaseCost = Form.useWatch('purchase_cost', form) || 0;
  const watchedIsBookable = Boolean(Form.useWatch('is_bookable', form));
  const watchedItemType = Form.useWatch('item_type', form) || defaultItemType;

  const syncKey = `${isOpen}:${initialData?.id ?? 'new'}:${defaultItemType}`;
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (isOpen) {
      setPreviewUrl(initialData?.image_url || '');
    }
  }

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      const resolvedType: InventoryClassification =
        initialData.is_bookable ||
        initialData.item_type === 'booking_resource' ||
        initialData.resolved_item_type === 'booking_resource'
          ? 'booking_resource'
          : initialData.item_type === 'stock' ||
              initialData.resolved_item_type === 'stock' ||
              (!initialData.item_type && Number(initialData.quantity || 1) > 1)
            ? 'stock'
            : 'asset';
      form.setFieldsValue({
        ...initialData,
        item_type: resolvedType,
        currency: initialData.currency || 'INR',
        is_bookable: Boolean(initialData.is_bookable || resolvedType === 'booking_resource'),
      });
    } else {
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const prefix =
        defaultItemType === 'stock' ? 'STK' : defaultItemType === 'booking_resource' ? 'RES' : 'AST-LAP';
      form.setFieldsValue({
        name: '',
        asset_id: `${prefix}-${randomSuffix}`,
        item_type: defaultItemType,
        category:
          defaultItemType === 'booking_resource'
            ? 'Meeting Rooms'
            : defaultItemType === 'stock'
              ? 'Equipment'
              : 'Laptops',
        description: '',
        brand_model: '',
        serial_number: '',
        quantity: defaultItemType === 'stock' ? 10 : 1,
        location: 'HQ - 3rd Floor',
        purchase_date: new Date().toISOString().slice(0, 10),
        purchase_cost: 0,
        currency: 'INR',
        condition_status: 'Good',
        image_url: '',
        status: 'Available',
        is_bookable: defaultItemType === 'booking_resource',
        notes: '',
      });
    }
  }, [initialData, isOpen, defaultItemType, form]);

  const handleGenerateAssetId = () => {
    const prefixMap: Record<string, string> = {
      Laptops: 'AST-LAP',
      Monitors: 'AST-MON',
      'Meeting Rooms': 'AST-ROM',
      Vehicles: 'AST-VEH',
      'Office Furniture': 'AST-FRN',
      Equipment: 'AST-EQP',
    };
    const cat = form.getFieldValue('category') || '';
    const prefix = prefixMap[cat] || 'AST-ITM';
    const num = Math.floor(1000 + Math.random() * 9000);
    form.setFieldValue('asset_id', `${prefix}-${num}`);
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    showToast({
      severity: 'info',
      summary: 'Uploading...',
      detail: 'Uploading image to Hostinger storage.',
    });

    try {
      const res = await uploadImage({ file, category: 'general' }).unwrap();
      const serverUrl = res.data?.url;
      if (serverUrl) {
        form.setFieldValue('image_url', serverUrl);
        showToast({
          severity: 'success',
          summary: 'Uploaded Successfully',
          detail: 'Asset image stored securely on server.',
        });
      }
    } catch {
      showToast({
        severity: 'error',
        summary: 'Upload Failed',
        detail: 'Failed to upload image. Please try again.',
      });
      setPreviewUrl(form.getFieldValue('image_url') || '');
    }
  };

  const handleFinish = async (values: Partial<InventoryItem>) => {
    const isBookableFinal = Boolean(values.is_bookable || values.item_type === 'booking_resource');
    await onSubmit({
      ...initialData,
      ...values,
      item_type: isBookableFinal ? 'booking_resource' : values.item_type || 'asset',
      currency: values.currency || 'INR',
      purchase_cost: parseFloat(String(values.purchase_cost || 0)) || 0,
      quantity: parseInt(String(values.quantity || 1), 10) || 1,
      is_bookable: isBookableFinal,
    });
  };

  return (
    <Modal
      open={isOpen}
      onCancel={onClose}
      width={860}
      centered
      destroyOnHidden
      maskClosable={!isLoading}
      styles={{ body: { maxHeight: '72vh', overflowY: 'auto', paddingTop: 12, paddingRight: 6 } }}
      title={
        <div className="flex items-center gap-3 pr-6">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Layers size={20} />
          </div>
          <div>
            <Space size={8} wrap>
              <span className="text-lg font-bold text-slate-900">
                {initialData ? 'Edit Inventory Asset' : 'Register New Inventory Asset'}
              </span>
              {initialData?.asset_id && (
                <AntTag className="font-mono font-semibold">{initialData.asset_id}</AntTag>
              )}
            </Space>
            <div className="text-xs font-normal text-slate-500">
              Track asset specs, location, and resource booking eligibility
            </div>
          </div>
        </div>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
            <span
              className={`w-2 h-2 rounded-full ${
                watchedIsBookable ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            <span>
              {watchedIsBookable
                ? 'Bookable Resource enabled'
                : watchedItemType === 'stock'
                  ? 'Tracked under Stocks'
                  : 'Registered as inventory asset'}
            </span>
            {Number(watchedPurchaseCost || 0) > 0 && (
              <AntTag>
                Valuation: {formatPriceWithCurrency(watchedPurchaseCost, watchedCurrency)}
              </AntTag>
            )}
          </div>
          <Space>
            <Button onClick={onClose} disabled={isLoading || isUploading}>
              Cancel
            </Button>
            <Button
              type="primary"
              loading={isLoading}
              disabled={isLoading || isUploading}
              icon={<CheckCircle2 size={14} />}
              onClick={() => form.submit()}>
              {isLoading ? 'Saving...' : initialData ? 'Update Asset' : 'Save to Inventory'}
            </Button>
          </Space>
        </div>
      }>
      <Form form={form} layout="vertical" onFinish={handleFinish} className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          <Tag size={13} className="text-blue-600" />
          <span>Core Identification</span>
        </div>

        <Row gutter={[12, 0]}>
          <Col xs={24} sm={14}>
            <Form.Item
              name="name"
              label="Asset / Item Name"
              rules={[
                { required: true, message: 'Please provide an item or asset name' },
                { whitespace: true, message: 'Item name cannot be blank' },
              ]}>
              <Input placeholder="e.g. MacBook Pro 16 M3 Max" />
            </Form.Item>
          </Col>

          <Col xs={24} sm={10}>
            <Form.Item
              name="asset_id"
              label="Unique Asset ID / SKU"
              rules={[{ required: true, message: 'Asset ID / SKU is required' }]}>
              <Input
                placeholder="e.g. AST-LAP-1029"
                className="font-mono uppercase"
                suffix={
                  <Button
                    type="link"
                    size="small"
                    icon={<RefreshCw size={12} />}
                    onClick={handleGenerateAssetId}
                    style={{ padding: 0, height: 'auto', fontSize: 11 }}>
                    Auto
                  </Button>
                }
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={[12, 0]}>
          <Col xs={24} sm={6}>
            <Form.Item name="item_type" label="Section / Type" rules={[{ required: true }]}>
              <Select
                options={ITEM_TYPE_OPTIONS}
                onChange={(val) => {
                  form.setFieldValue('is_bookable', val === 'booking_resource');
                }}
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={6}>
            <Form.Item name="category" label="Category" rules={[{ required: true }]}>
              <Select options={CATEGORY_OPTIONS} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={6}>
            <Form.Item name="condition_status" label="Condition" rules={[{ required: true }]}>
              <Select options={CONDITION_OPTIONS} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={6}>
            <Form.Item name="status" label="Current Status" rules={[{ required: true }]}>
              <Select options={STATUS_OPTIONS} />
            </Form.Item>
          </Col>
        </Row>

        <Alert
          type={watchedIsBookable ? 'warning' : 'info'}
          style={{ borderRadius: 12 }}
          message={
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <Sparkles size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900">
                      Available as a Bookable Resource
                    </span>
                    <AntTag color={watchedIsBookable ? 'gold' : 'default'}>
                      {watchedIsBookable ? 'BOOKABLE (ON)' : 'INVENTORY ONLY (OFF)'}
                    </AntTag>
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    When enabled, employees can reserve this item via the Resource Booking calendar.
                  </div>
                </div>
              </div>
              <Form.Item name="is_bookable" valuePropName="checked" style={{ marginBottom: 0 }}>
                <Switch
                  onChange={(checked) => {
                    form.setFieldValue(
                      'item_type',
                      checked ? 'booking_resource' : watchedItemType === 'stock' ? 'stock' : 'asset'
                    );
                  }}
                />
              </Form.Item>
            </div>
          }
        />

        <Divider style={{ margin: '12px 0' }} />

        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          <Cpu size={13} className="text-blue-600" />
          <span>Hardware & Allocation Details</span>
        </div>

        <Row gutter={[12, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item name="brand_model" label="Brand / Model">
              <Input placeholder="e.g. Apple MacBook Pro 16" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="serial_number" label="Serial Number">
              <Input placeholder="e.g. C02G901XMD6R" className="font-mono uppercase" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={[12, 0]}>
          <Col xs={12} sm={6}>
            <Form.Item name="quantity" label="Quantity">
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={12} sm={10}>
            <Form.Item name="location" label="Location">
              <Input placeholder="e.g. HQ - 3rd Floor Lab" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={8}>
            <Form.Item name="purchase_date" label="Purchase Date">
              <Input type="date" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={[12, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item name="currency" label="Currency">
              <Select showSearch optionFilterProp="label" options={CURRENCY_SELECT_OPTIONS} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="purchase_cost" label="Purchase Cost / Valuation">
              <InputNumber
                min={0}
                step={0.01}
                style={{ width: '100%' }}
                prefix={getCurrencySymbol(watchedCurrency)}
                placeholder="0.00"
              />
            </Form.Item>
          </Col>
        </Row>

        <Divider style={{ margin: '12px 0' }} />

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <ImageIcon size={13} className="text-blue-600" />
            <span>Asset Visual / Photograph</span>
          </div>
          <StorageDestinationSelector compact />
        </div>

        <Card size="small" style={{ borderStyle: 'dashed', borderRadius: 12, background: '#F8FAFC' }}>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            {previewUrl ? (
              <div className="w-24 h-24 rounded-xl overflow-hidden border border-slate-200 shrink-0 relative group bg-white">
                <img
                  src={resolveImageUrl(previewUrl)}
                  alt="Asset Preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setPreviewUrl('');
                    form.setFieldValue('image_url', '');
                  }}
                  className="absolute inset-0 bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 text-xs font-bold">
                  <Trash2 size={15} />
                  <span>Remove</span>
                </button>
              </div>
            ) : (
              <div className="w-24 h-24 rounded-xl bg-white flex flex-col items-center justify-center text-slate-400 border border-slate-200 shrink-0">
                <UploadCloud size={22} className="mb-1" />
                <span className="text-[10px] font-bold">No Image</span>
              </div>
            )}

            <div className="flex-1 w-full flex flex-col gap-2">
              <div className="flex items-center gap-3 flex-wrap">
                <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-all">
                  <UploadCloud size={14} />
                  <span>{isUploading ? 'Uploading...' : 'Choose Image File'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageFileChange}
                    disabled={isUploading}
                  />
                </label>
                <span className="text-[11px] text-slate-500">or enter direct URL below</span>
              </div>
              <Form.Item name="image_url" style={{ marginBottom: 0 }}>
                <Input
                  placeholder="https://... direct image URL"
                  onChange={(e) => setPreviewUrl(e.target.value)}
                />
              </Form.Item>
            </div>
          </div>
        </Card>

        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 pt-2">
          <FileText size={13} className="text-blue-600" />
          <span>Documentation & Notes</span>
        </div>

        <Row gutter={[12, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item name="description" label="Asset Description" style={{ marginBottom: 0 }}>
              <Input.TextArea
                rows={3}
                placeholder="Technical specifications, components, and hardware breakdown..."
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="notes"
              label="Internal Notes & Maintenance Instructions"
              style={{ marginBottom: 0 }}>
              <Input.TextArea
                rows={3}
                placeholder="Warranty expiry, maintenance cadence, service history..."
              />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
