import { useEffect, useMemo } from 'react';
import { CalendarClock, CheckCircle2, XCircle } from 'lucide-react';
import { Alert, Button, Col, ConfigProvider, Form, Input, Modal, Row, Select, Space } from 'antd';

import type { ResourceBooking } from '../../../api/resourceBookingSlice';

import { cleanResourceLabel, getResourceTypeMeta } from './resourceTypeMeta';
import type { Resource, CreateResourceBookingRequest } from '../types/index.types';

interface ResourceBookingModalProps {
  open: boolean;
  resource: Resource | null;
  resources: Resource[];
  bookings: ResourceBooking[];
  onClose: () => void;
  onSubmit: (data: CreateResourceBookingRequest) => Promise<void>;
  isSubmitting?: boolean;
}

interface BookingFormValues {
  resource_id?: number;
  start_datetime: string;
  end_datetime: string;
  purpose?: string;
  notes?: string;
}

function getResourceTypeIcon(type?: string, name?: string) {
  const { icon: Icon, badgeClass } = getResourceTypeMeta(type, name);
  return (
    <span className={`inline-flex items-center justify-center w-5 h-5 rounded-md ${badgeClass}`}>
      <Icon size={12} />
    </span>
  );
}

const ResourceBookingModal = ({
  open,
  resource,
  resources,
  bookings,
  onClose,
  onSubmit,
  isSubmitting = false,
}: ResourceBookingModalProps) => {
  const [form] = Form.useForm<BookingFormValues>();

  const selectedResourceId = Form.useWatch('resource_id', form);
  const startDatetime = Form.useWatch('start_datetime', form);
  const endDatetime = Form.useWatch('end_datetime', form);

  useEffect(() => {
    if (!open) return;
    form.setFieldsValue({
      resource_id: resource?.id ?? undefined,
      start_datetime: '',
      end_datetime: '',
      purpose: '',
      notes: '',
    });
  }, [open, resource, form]);

  const invalidTime = useMemo(() => {
    if (!startDatetime || !endDatetime) return false;
    return new Date(endDatetime).getTime() <= new Date(startDatetime).getTime();
  }, [startDatetime, endDatetime]);

  const conflictingBooking = useMemo(() => {
    if (!selectedResourceId || !startDatetime || !endDatetime || invalidTime) {
      return null;
    }

    const targetId = Number(selectedResourceId);
    const start = new Date(startDatetime);
    const end = new Date(endDatetime);

    return (
      bookings.find((booking) => {
        if (Number(booking.resource_id) !== targetId) return false;
        if (
          booking.status === 'Cancelled' ||
          booking.status === 'Rejected' ||
          booking.status === 'Completed'
        ) {
          return false;
        }
        const bookingStart = new Date(booking.start_datetime);
        const bookingEnd = new Date(booking.end_datetime);
        return start < bookingEnd && end > bookingStart;
      }) ?? null
    );
  }, [bookings, selectedResourceId, startDatetime, endDatetime, invalidTime]);

  const canCheckAvailability =
    Boolean(selectedResourceId) && Boolean(startDatetime) && Boolean(endDatetime) && !invalidTime;

  const isAvailable = canCheckAvailability && !conflictingBooking;

  const handleFinish = async (values: BookingFormValues) => {
    if (isSubmitting || !values.resource_id || invalidTime || conflictingBooking) return;

    const bookingData: CreateResourceBookingRequest = {
      resource_id: Number(values.resource_id),
      start_datetime: values.start_datetime,
      end_datetime: values.end_datetime,
      purpose: values.purpose?.trim() || '',
      notes: values.notes?.trim() || undefined,
    };

    await onSubmit(bookingData);
  };

  return (
    <Modal
      open={open}
      onCancel={() => {
        if (!isSubmitting) onClose();
      }}
      width={560}
      centered
      destroyOnHidden
      maskClosable={!isSubmitting}
      title={
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
            <CalendarClock size={18} />
          </div>
          <div>
            <div className="text-base font-bold text-foreground">Book Resource</div>
            <div className="text-xs font-normal text-muted">
              Create a reservation for a company resource.
            </div>
          </div>
        </div>
      }
      footer={
        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="primary"
            loading={isSubmitting}
            disabled={!isAvailable || isSubmitting}
            onClick={() => form.submit()}>
            {isSubmitting ? 'Booking...' : 'Book Resource'}
          </Button>
        </div>
      }>
      <ConfigProvider
        theme={{
          components: {
            Input: { controlHeight: 38, paddingBlock: 6, paddingInline: 12 },
            Select: { controlHeight: 38 },
          },
        }}>
        <Form form={form} layout="vertical" onFinish={handleFinish} className="mt-4">
        <Form.Item
          name="resource_id"
          label="Resource"
          rules={[{ required: true, message: 'Please select a resource' }]}>
          <Select
            showSearch
            optionFilterProp="searchText"
            placeholder="Select resource"
            disabled={isSubmitting}
            options={resources.map((item) => {
              const name = cleanResourceLabel(item.name);
              const location = cleanResourceLabel(item.location);
              return {
                value: item.id,
                searchText: `${name} ${item.type} ${location}`,
                label: (
                  <Space size={8}>
                    {getResourceTypeIcon(item.type, name)}
                    <span>{name}</span>
                    {location && <span className="text-xs text-muted">({location})</span>}
                  </Space>
                ),
              };
            })}
          />
        </Form.Item>

        <Row gutter={[12, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="start_datetime"
              label="Start Date & Time"
              rules={[{ required: true, message: 'Start date & time is required' }]}>
              <Input type="datetime-local" disabled={isSubmitting} />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              name="end_datetime"
              label="End Date & Time"
              rules={[{ required: true, message: 'End date & time is required' }]}
              validateStatus={invalidTime ? 'error' : undefined}
              help={
                invalidTime ? 'End date and time must be after the start date and time.' : undefined
              }>
              <Input type="datetime-local" disabled={isSubmitting} />
            </Form.Item>
          </Col>
        </Row>

        {canCheckAvailability && (
          <Alert
            type={conflictingBooking ? 'error' : 'success'}
            showIcon
            icon={conflictingBooking ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
            className="mb-4"
            message={conflictingBooking ? 'Resource is not available' : 'Resource is available'}
            description={
              conflictingBooking
                ? `Already booked from ${new Date(conflictingBooking.start_datetime).toLocaleString()} to ${new Date(conflictingBooking.end_datetime).toLocaleString()}.`
                : 'This resource is available for the selected time slot.'
            }
          />
        )}

        <Form.Item name="purpose" label="Purpose">
          <Input.TextArea
            rows={3}
            placeholder="Why do you need this resource?"
            disabled={isSubmitting}
          />
        </Form.Item>

        <Form.Item name="notes" label="Notes (Optional)" style={{ marginBottom: 0 }}>
          <Input.TextArea
            rows={2}
            placeholder="Additional instructions or notes..."
            disabled={isSubmitting}
          />
        </Form.Item>
      </Form>
      </ConfigProvider>
    </Modal>
  );
};

export default ResourceBookingModal;
