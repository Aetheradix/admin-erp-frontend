import { FileUpload } from '@/shared/components/ui/composed/FileUpload';
import { StorageDestinationSelector } from '@/shared/components/ui/composed/StorageDestinationSelector';
import { getPreferredStorageMode, isPdfAsset, type StorageModeTier } from '@/utils/storageMode';
import { Button, Card, Col, Form, Input, InputNumber, Row, Select } from 'antd';
import { CheckCircle2, FileText, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Reimbursement } from '../reimbursements/types';
import { REIMBURSEMENT_FORM_CATEGORIES } from '../reimbursements/constants';

interface FinanceFormProps {
  onSubmit: (data: Partial<Reimbursement> & { storageMode?: StorageModeTier }) => void;
  onCancel: () => void;
}

export const FinanceForm = ({ onSubmit, onCancel }: FinanceFormProps) => {
  const [form] = Form.useForm<Partial<Reimbursement>>();
  const [receiptUrl, setReceiptUrl] = useState('');
  const [receiptName, setReceiptName] = useState('');
  const [receiptMime, setReceiptMime] = useState('');
  const [storageMode, setStorageMode] = useState<StorageModeTier | undefined>(
    () => getPreferredStorageMode()
  );

  const handleFinish = (values: Partial<Reimbursement>) => {
    onSubmit({
      ...values,
      receiptUrl: receiptUrl || undefined,
      storageMode: storageMode || getPreferredStorageMode(),
      status: 'Pending',
    });
  };

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={{
        item: '',
        category: 'Equipment',
        amount: undefined,
        date: new Date().toISOString().split('T')[0],
        description: '',
      }}
      onFinish={handleFinish}>
      <Row gutter={[24, 16]}>
        <Col xs={24} md={12}>
          <Form.Item
            name="item"
            label="Item / Expense Name"
            rules={[{ required: true, message: 'Please enter the expense item name' }]}>
            <Input placeholder="e.g. Ergonomic Keyboard" />
          </Form.Item>

          <Form.Item
            name="category"
            label="Category"
            rules={[{ required: true, message: 'Please select a category' }]}>
            <Select options={[...REIMBURSEMENT_FORM_CATEGORIES]} placeholder="Select category" />
          </Form.Item>

          <Form.Item
            name="description"
            label="Description / Justification"
            rules={[{ required: true, message: 'Please provide a justification' }]}>
            <Input.TextArea
              rows={4}
              placeholder="Briefly explain the intent of this acquisition..."
            />
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item
            name="amount"
            label="Amount (₹)"
            rules={[{ required: true, message: 'Please enter the amount' }]}>
            <InputNumber min={0} step={0.01} style={{ width: '100%' }} placeholder="0.00" />
          </Form.Item>

          <Form.Item
            name="date"
            label="Expense Date"
            rules={[{ required: true, message: 'Please select the expense date' }]}>
            <Input type="date" />
          </Form.Item>

          <div className="mb-2 flex justify-end">
            <StorageDestinationSelector compact value={storageMode} onChange={setStorageMode} />
          </div>
          <Card
            size="small"
            style={{ borderStyle: 'dashed', borderRadius: 16, background: '#F8FAFC' }}
            className="relative overflow-hidden group">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                Evidence Upload (PDF / Image)
              </span>
              {receiptUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setReceiptUrl('');
                    setReceiptName('');
                    setReceiptMime('');
                  }}
                  className="relative z-10 inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:underline cursor-pointer">
                  <Trash2 size={12} /> Clear
                </button>
              )}
            </div>
            <div className="flex flex-col items-center justify-center py-5 gap-2">
              {receiptUrl && !isPdfAsset(receiptUrl, receiptMime, receiptName) ? (
                <img
                  src={receiptUrl}
                  alt={receiptName || 'Receipt preview'}
                  className="h-24 w-auto max-w-full rounded-lg object-contain border border-slate-200 bg-white p-1"
                />
              ) : (
                <div className="w-11 h-11 rounded-xl bg-white flex items-center justify-center text-blue-600 shadow-sm">
                  {receiptUrl ? (
                    <CheckCircle2 size={22} className="text-emerald-600" />
                  ) : (
                    <FileText size={20} />
                  )}
                </div>
              )}
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider text-center max-w-full truncate px-2">
                {receiptUrl
                  ? `${receiptName || 'Receipt'} attached`
                  : 'Click to upload PDF receipt or image'}
              </span>
            </div>
            <FileUpload
              mode="basic"
              auto
              accept="image/*,.pdf,application/pdf"
              className="absolute inset-0 opacity-0 cursor-pointer"
              onUpload={(e) => {
                setReceiptUrl(e.base64 || '');
                setReceiptName(e.files?.[0]?.name || '');
                setReceiptMime(e.files?.[0]?.type || '');
              }}
            />
          </Card>
        </Col>
      </Row>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-4 mt-4 border-t border-slate-200">
        <Button onClick={onCancel}>Discard</Button>
        <Button type="primary" htmlType="submit">
          Submit Request
        </Button>
      </div>
    </Form>
  );
};
