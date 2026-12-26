import React, { useState } from 'react';
import { Alert, Button, Card, Checkbox, Form, Input, Modal, Select, Space, Tag } from 'antd';
import { AlertTriangle, User, Calendar, Ban, IndianRupee } from 'lucide-react';
import type { PayrollRecord } from '../PayrollPage';

interface VoidPayrollModalProps {
  isOpen: boolean;
  record: PayrollRecord | null;
  isLoading?: boolean;
  onClose: () => void;
  onConfirm: (reason: string, notes: string) => Promise<void>;
}

const VOID_REASONS = [
  'Incorrect tax calculation (TDS / Deductions)',
  'Wrong base salary or allowance amount',
  'Incorrect working days / LOP calculation',
  'Wrong tax regime applied (Old vs New Regime)',
  'Duplicate payroll slip generated',
  'Clerical / manual entry error',
  'Other calculation discrepancy',
];

export const VoidPayrollModal: React.FC<VoidPayrollModalProps> = ({
  isOpen,
  record,
  isLoading = false,
  onClose,
  onConfirm,
}) => {
  const [selectedReason, setSelectedReason] = useState<string>(VOID_REASONS[0]);
  const [customNotes, setCustomNotes] = useState<string>('');
  const [confirmChecked, setConfirmChecked] = useState<boolean>(false);
  const [prevIsOpen, setPrevIsOpen] = useState<boolean>(isOpen);

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setSelectedReason(VOID_REASONS[0]);
      setCustomNotes('');
      setConfirmChecked(false);
    }
  }

  if (!record) return null;

  const handleSubmit = async () => {
    if (!selectedReason || !confirmChecked) return;
    await onConfirm(selectedReason, customNotes.trim());
  };

  return (
    <Modal
      open={isOpen}
      onCancel={() => {
        if (!isLoading) onClose();
      }}
      width={560}
      centered
      destroyOnClose
      maskClosable={!isLoading}
      title={
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div>
            <Space size={8}>
              <span className="text-base font-bold text-slate-900">Mark Payroll as Void</span>
              <Tag color="error">Action Required</Tag>
            </Space>
            <div className="text-xs font-normal text-slate-500">
              Invalidate incorrect salary computations, wrong TDS deductions, or clerical errors.
            </div>
          </div>
        </div>
      }
      footer={
        <div className="flex justify-end gap-2 pt-2">
          <Button disabled={isLoading} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="primary"
            danger
            loading={isLoading}
            disabled={isLoading || !confirmChecked}
            icon={<Ban size={14} />}
            onClick={() => void handleSubmit()}>
            {isLoading ? 'Voiding Payroll...' : 'Confirm & Mark as Void'}
          </Button>
        </div>
      }>
      <Form layout="vertical" className="mt-3 space-y-4">
        <Card size="small" style={{ background: '#F8FAFC', borderRadius: 12 }}>
          <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-200/80">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                <User size={15} />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">{record.employeeName}</div>
                <div className="text-[11px] text-slate-500">
                  ID: {record.employeeCode} • {record.department}
                </div>
              </div>
            </div>
            <Tag className="font-mono font-bold">{record.paySlipNo}</Tag>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <Calendar size={14} className="text-slate-400" />
              <span>
                Period: <strong>{record.monthYear}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <IndianRupee size={14} className="text-slate-400" />
              <span>
                Net Pay:{' '}
                <strong className="text-slate-900">
                  ₹{Number(record.total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </strong>
              </span>
            </div>
          </div>
        </Card>

        <Form.Item label="Reason for Voiding" required style={{ marginBottom: 12 }}>
          <Select
            value={selectedReason}
            onChange={(val) => setSelectedReason(val)}
            disabled={isLoading}
            options={VOID_REASONS.map((r) => ({ value: r, label: r }))}
          />
        </Form.Item>

        <Form.Item
          label={
            <span>
              Discrepancy Details & Justification{' '}
              <span className="text-slate-400 font-normal">(Optional)</span>
            </span>
          }
          style={{ marginBottom: 12 }}>
          <Input.TextArea
            rows={3}
            value={customNotes}
            onChange={(e) => setCustomNotes(e.target.value)}
            disabled={isLoading}
            placeholder="e.g. TDS was computed under Old Tax Regime instead of New Regime rebate, or base salary miscalculated by ₹10,000. Replacement payslip to be issued."
          />
        </Form.Item>

        <Alert
          type="error"
          showIcon
          icon={<Ban size={15} />}
          message="What happens when marked as Void:"
          description={
            <ul className="list-disc list-inside space-y-0.5 text-[11px] mt-1">
              <li>
                This payslip is flagged as <strong>VOID</strong> across financial records and
                reports.
              </li>
              <li>
                A diagonal <strong>VOID watermark</strong> and cancellation banner will appear on
                the payslip.
              </li>
              <li>
                An official audit log entry is saved under the{' '}
                <strong>3-month retention policy</strong>.
              </li>
            </ul>
          }
        />

        <Checkbox
          checked={confirmChecked}
          onChange={(e) => setConfirmChecked(e.target.checked)}
          disabled={isLoading}>
          <span className="text-xs text-slate-700 font-medium">
            I confirm this payroll contains calculation errors and should be marked void.
          </span>
        </Checkbox>
      </Form>
    </Modal>
  );
};

export default VoidPayrollModal;
