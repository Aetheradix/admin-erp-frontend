import { Button, Col, Form, Input, InputNumber, Row, Select, Upload } from 'antd';
import { UploadCloud } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../constants';

interface ExpenseBasicFieldsProps {
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  amountInput: string;
  onAmountChange: (value: string) => void;
  receiptFile?: File | null;
  onReceiptFileChange?: (file: File | null) => void;
}

export function ExpenseBasicFields({
  selectedCategory,
  onCategoryChange,
  amountInput,
  onAmountChange,
  receiptFile,
  onReceiptFileChange,
}: ExpenseBasicFieldsProps) {
  return (
    <>
      <Form.Item
        name="title"
        label="Title"
        rules={[
          { required: true, message: 'Title is required' },
          { whitespace: true, message: 'Title cannot be blank' },
        ]}>
        <Input placeholder="e.g. Flight tickets or Team Dinner" />
      </Form.Item>

      <Row gutter={[12, 0]}>
        <Col xs={24} sm={8}>
          <Form.Item
            name="amount"
            label="Total Amount"
            rules={[{ required: true, message: 'Amount is required' }]}>
            <InputNumber
              min={0}
              step={0.01}
              style={{ width: '100%' }}
              placeholder="0.00"
              value={amountInput === '' ? undefined : Number(amountInput)}
              onChange={(val) => onAmountChange(val === null ? '' : String(val))}
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={8}>
          <Form.Item
            name="expenseDate"
            label="Expense Date"
            rules={[{ required: true, message: 'Expense date is required' }]}>
            <Input type="date" />
          </Form.Item>
        </Col>

        <Col xs={24} sm={8}>
          <Form.Item name="category" label="Category" rules={[{ required: true }]}>
            <Select
              value={selectedCategory}
              onChange={(val) => onCategoryChange(val)}
              options={EXPENSE_CATEGORIES.filter((c) => c !== 'All').map((category) => ({
                value: category,
                label: category,
              }))}
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[12, 0]}>
        <Col xs={24} sm={12}>
          <Form.Item name="vendor_name" label="Vendor">
            <Input placeholder="e.g. Delta Airlines / Marriott" />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item name="payment_mode" label="Payment Mode">
            <Input placeholder="e.g. Corporate Card" />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item label="Receipt Attachment">
        <Upload
          maxCount={1}
          beforeUpload={(file) => {
            onReceiptFileChange?.(file);
            return false;
          }}
          onRemove={() => {
            onReceiptFileChange?.(null);
          }}
          fileList={
            receiptFile
              ? [{ uid: '-1', name: receiptFile.name, status: 'done' }]
              : []
          }>
          <Button icon={<UploadCloud size={15} />}>Upload Receipt</Button>
        </Upload>
      </Form.Item>
    </>
  );
}
