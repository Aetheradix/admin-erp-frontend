import React, { useEffect } from 'react';
import { Alert, Button, Col, ConfigProvider, Form, Input, Modal, Row } from 'antd';
import { showToast } from '@/shared/components/ui/composed/Toast.utils';
import { CalendarClock, Clock } from 'lucide-react';
import type { InventoryItem } from '@/types/inventory';

interface BookResourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: InventoryItem | null;
  onBook: (
    itemId: number,
    bookingData: { start_datetime: string; end_datetime: string; purpose?: string; notes?: string }
  ) => Promise<void>;
  isLoading?: boolean;
}

interface BookResourceFormValues {
  start_datetime: string;
  end_datetime: string;
  purpose: string;
  notes?: string;
}

function getDefaultDates() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);

  const tomorrowEnd = new Date(tomorrow);
  tomorrowEnd.setHours(12, 0, 0, 0);

  return {
    start_datetime: tomorrow.toISOString().slice(0, 16),
    end_datetime: tomorrowEnd.toISOString().slice(0, 16),
  };
}

export const BookResourceModal: React.FC<BookResourceModalProps> = ({
  isOpen,
  onClose,
  item,
  onBook,
  isLoading = false,
}) => {
  const [form] = Form.useForm<BookResourceFormValues>();

  useEffect(() => {
    if (!isOpen) return;
    const defaults = getDefaultDates();
    form.setFieldsValue({
      start_datetime: defaults.start_datetime,
      end_datetime: defaults.end_datetime,
      purpose: '',
      notes: '',
    });
  }, [isOpen, item, form]);

  if (!item) return null;

  const handleFinish = async (values: BookResourceFormValues) => {
    if (!values.start_datetime || !values.end_datetime) {
      showToast({
        severity: 'warn',
        summary: 'Dates Required',
        detail: 'Please specify both start and end date/time for the reservation.',
      });
      return;
    }

    if (new Date(values.end_datetime) <= new Date(values.start_datetime)) {
      showToast({
        severity: 'warn',
        summary: 'Invalid Timeframe',
        detail: 'End date/time must be strictly after the start date/time.',
      });
      return;
    }

    await onBook(item.id, {
      start_datetime: values.start_datetime,
      end_datetime: values.end_datetime,
      purpose: values.purpose?.trim() || `Reservation for ${item.name}`,
      notes: values.notes?.trim(),
    });
    onClose();
  };

  return (
    <Modal
      open={isOpen}
      onCancel={() => {
        if (!isLoading) onClose();
      }}
      width={540}
      centered
      destroyOnHidden
      maskClosable={!isLoading}
      title={
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
            <CalendarClock size={20} />
          </div>
          <div>
            <div className="text-base font-bold text-foreground">Schedule Resource Reservation</div>
            <div className="text-xs font-normal text-muted">
              Reserve &quot;{item.name}&quot; ({item.category} &bull; {item.location})
            </div>
          </div>
        </div>
      }
      footer={
        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="primary" loading={isLoading} onClick={() => form.submit()}>
            {isLoading ? 'Verifying & Booking...' : 'Confirm Reservation'}
          </Button>
        </div>
      }>
      <ConfigProvider
        theme={{
          components: {
            Input: { controlHeight: 38, paddingBlock: 6, paddingInline: 12 },
          },
        }}>
        <Form form={form} layout="vertical" onFinish={handleFinish} className="mt-4">
        <Alert
          type="info"
          showIcon
          icon={<Clock size={15} />}
          className="mb-4"
          message="Backend verification will ensure no overlapping bookings exist for this resource slot."
        />

        <Row gutter={[12, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="start_datetime"
              label="Start Date & Time"
              rules={[{ required: true, message: 'Start date & time is required' }]}>
              <Input type="datetime-local" disabled={isLoading} />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              name="end_datetime"
              label="End Date & Time"
              rules={[{ required: true, message: 'End date & time is required' }]}>
              <Input type="datetime-local" disabled={isLoading} />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="purpose"
          label="Booking Purpose / Meeting Title"
          rules={[{ required: true, message: 'Booking purpose is required' }]}>
          <Input
            placeholder="e.g. Q3 Strategic Planning / Client Product Demo"
            disabled={isLoading}
          />
        </Form.Item>

        <Form.Item name="notes" label="Special Requirements or Notes" style={{ marginBottom: 0 }}>
          <Input.TextArea
            rows={2}
            placeholder="Catering, projector setup, additional microphones, specific driver notes..."
            disabled={isLoading}
          />
        </Form.Item>
      </Form>
      </ConfigProvider>
    </Modal>
  );
};
