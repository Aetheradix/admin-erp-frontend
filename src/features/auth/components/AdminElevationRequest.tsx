import { useState } from 'react';
import { useRequestAdminElevationMutation } from '../api/authApiSlice';
import { Shield, Send, AlertCircle, Clock } from 'lucide-react';
import { Alert, Button, Form, Input, Result } from 'antd';
import { showToast } from '@/shared/components/ui/composed/Toast.utils';

interface AdminElevationRequestProps {
  onSuccess?: () => void;
}

export function AdminElevationRequest({ onSuccess }: AdminElevationRequestProps) {
  const [reason, setReason] = useState('');
  const [requestElevation, { isLoading, isSuccess, isError, error }] =
    useRequestAdminElevationMutation();

  const handleSubmit = async () => {
    if (!reason.trim()) return;

    try {
      await requestElevation({ reason }).unwrap();
      showToast({
        severity: 'success',
        summary: 'Success',
        detail: 'Elevation request submitted.',
        life: 3000,
      });
      if (onSuccess) onSuccess();
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: apiErr.data?.message || 'Failed to submit request.',
        life: 3000,
      });
    }
  };

  if (isSuccess) {
    return (
      <Result
        status="success"
        icon={
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
            <Shield size={32} />
          </div>
        }
        title="Request Submitted"
        subTitle="Your application for administrative access is now under review. You will be notified once a decision is made."
      />
    );
  }

  return (
    <Form layout="vertical" onFinish={() => void handleSubmit()} className="p-4 sm:p-6 space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2.5 text-slate-900">
          <Shield size={22} className="text-blue-600" />
          <h2 className="text-xl font-bold m-0">Administrative Access</h2>
        </div>
        <p className="text-xs text-slate-500 m-0">
          Please provide a clear justification for why you require administrative privileges. This
          request will be reviewed by the current admin team.
        </p>
      </div>

      <Form.Item
        label={
          <span className="flex items-center gap-1.5 text-xs font-semibold">
            <AlertCircle size={12} /> Justification / Reason
          </span>
        }
        required>
        <Input.TextArea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={5}
          placeholder="e.g., I need access to manage payroll and employee records for the HR department..."
        />
      </Form.Item>

      {isError && (
        <Alert
          type="error"
          showIcon
          message={
            (error as { data?: { message?: string } })?.data?.message ||
            'Failed to submit request. Please try again later.'
          }
        />
      )}

      <div className="space-y-2">
        <Button
          type="primary"
          htmlType="submit"
          block
          size="large"
          loading={isLoading}
          disabled={!reason.trim()}
          icon={<Send size={15} />}>
          Submit Elevation Request
        </Button>
        <div className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1.5">
          <Clock size={12} /> Standard review time: 24-48 hours
        </div>
      </div>
    </Form>
  );
}
