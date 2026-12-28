import { Button, Form, Input, Modal, Select } from 'antd';
import { useCreateLeaveTypeMutation, type LeaveType } from '../../../api/leaveSlice';
import { showToast } from '@/shared/components/ui/composed/Toast.utils';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function LeaveTypeFormModal({ open, onClose }: Props) {
  const [form] = Form.useForm<Pick<LeaveType, 'code' | 'name' | 'category'>>();
  const [createType, { isLoading }] = useCreateLeaveTypeMutation();

  const submit = async (values: Pick<LeaveType, 'code' | 'name' | 'category'>) => {
    try {
      await createType({ ...values, code: values.code.trim().toUpperCase(), name: values.name.trim(), is_active: true }).unwrap();
      showToast({ severity: 'success', summary: 'Leave type created', detail: values.name });
      form.resetFields();
      onClose();
    } catch (error: unknown) {
      const message = (error as { data?: { message?: string } })?.data?.message;
      showToast({ severity: 'error', summary: 'Could not create leave type', detail: message || 'Please try again.' });
    }
  };

  return (
    <Modal open={open} title="Create Leave Type" onCancel={onClose} footer={null} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={submit} initialValues={{ category: 'PAID' }}>
        <Form.Item name="code" label="Code" rules={[{ required: true, whitespace: true, message: 'Enter a leave code' }]}>
          <Input maxLength={30} placeholder="Leave code" />
        </Form.Item>
        <Form.Item name="name" label="Name" rules={[{ required: true, whitespace: true, message: 'Enter a leave name' }]}>
          <Input maxLength={100} placeholder="Leave type name" />
        </Form.Item>
        <Form.Item name="category" label="Category" rules={[{ required: true }]}>
          <Select options={['PAID', 'UNPAID', 'STATUTORY', 'COMP_OFF', 'SPECIAL'].map((value) => ({ value, label: value.replace('_', ' ') }))} />
        </Form.Item>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={isLoading}>Create</Button>
        </div>
      </Form>
    </Modal>
  );
}
