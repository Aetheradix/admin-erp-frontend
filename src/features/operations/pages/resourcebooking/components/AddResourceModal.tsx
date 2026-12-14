import { Building2, CalendarPlus, Car, Monitor, Shapes } from 'lucide-react';
import { Button, Col, ConfigProvider, Form, Input, InputNumber, Modal, Row, Select, Space } from 'antd';

import type { CreateResourceRequest } from '../../../api/resourceBookingSlice';

interface AddResourceModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateResourceRequest) => Promise<void>;
  isSubmitting?: boolean;
}

interface AddResourceFormValues {
  name: string;
  type: string;
  location?: string;
  capacity?: number | null;
  description?: string;
}

const RESOURCE_TYPE_OPTIONS = [
  {
    value: 'Room',
    label: (
      <Space size={6}>
        <Building2 size={14} className="text-blue-600" />
        <span>Room</span>
      </Space>
    ),
  },
  {
    value: 'Equipment',
    label: (
      <Space size={6}>
        <Monitor size={14} className="text-indigo-600" />
        <span>Equipment</span>
      </Space>
    ),
  },
  {
    value: 'Vehicle',
    label: (
      <Space size={6}>
        <Car size={14} className="text-emerald-600" />
        <span>Vehicle</span>
      </Space>
    ),
  },
  {
    value: 'Other',
    label: (
      <Space size={6}>
        <Shapes size={14} className="text-primary" />
        <span>Other</span>
      </Space>
    ),
  },
];

const AddResourceModal = ({
  open,
  onClose,
  onSubmit,
  isSubmitting = false,
}: AddResourceModalProps) => {
  const [form] = Form.useForm<AddResourceFormValues>();

  const handleClose = () => {
    if (isSubmitting) return;
    form.resetFields();
    onClose();
  };

  const handleFinish = async (values: AddResourceFormValues) => {
    const data: CreateResourceRequest = {
      name: values.name.trim(),
      type: values.type || undefined,
      location: values.location?.trim() || undefined,
      description: values.description?.trim() || undefined,
      capacity: values.capacity ?? null,
      is_active: true,
    };
    await onSubmit(data);
    form.resetFields();
  };

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      width={540}
      centered
      destroyOnHidden
      maskClosable={!isSubmitting}
      title={
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
            <CalendarPlus size={18} />
          </div>
          <div>
            <div className="text-base font-bold text-foreground">Add Resource</div>
            <div className="text-xs font-normal text-muted">
              Add a company resource that can be booked.
            </div>
          </div>
        </div>
      }
      footer={
        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="primary" loading={isSubmitting} onClick={() => form.submit()}>
            {isSubmitting ? 'Adding...' : 'Add Resource'}
          </Button>
        </div>
      }>
      <ConfigProvider
        theme={{
          components: {
            Input: { controlHeight: 38, paddingBlock: 6, paddingInline: 12 },
            Select: { controlHeight: 38 },
            InputNumber: { controlHeight: 38 },
          },
        }}>
        <Form
          form={form}
          layout="vertical"
          initialValues={{ type: 'Equipment' }}
          onFinish={handleFinish}
          className="mt-4">
        <Form.Item
          name="name"
          label="Resource Name"
          rules={[
            { required: true, message: 'Resource name is required' },
            { whitespace: true, message: 'Resource name cannot be blank' },
          ]}>
          <Input placeholder="e.g. Conference Room A / MacBook Pro" disabled={isSubmitting} />
        </Form.Item>

        <Row gutter={[12, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item name="type" label="Type" rules={[{ required: true }]}>
              <Select options={RESOURCE_TYPE_OPTIONS} disabled={isSubmitting} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="capacity" label="Capacity">
              <InputNumber
                min={0}
                style={{ width: '100%' }}
                placeholder="e.g. 8"
                disabled={isSubmitting}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="location" label="Location">
          <Input placeholder="e.g. 2nd Floor, East Wing" disabled={isSubmitting} />
        </Form.Item>

        <Form.Item name="description" label="Description" style={{ marginBottom: 0 }}>
          <Input.TextArea
            rows={3}
            placeholder="Describe specifications, included equipment, or usage rules..."
            disabled={isSubmitting}
          />
        </Form.Item>
      </Form>
      </ConfigProvider>
    </Modal>
  );
};

export default AddResourceModal;
