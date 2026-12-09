import { AlertTriangle, Trash2 } from 'lucide-react';
import { Alert, Col, Form, Modal, Row, Select } from 'antd';
import { AUDIT_MONTH_NAMES, AUDIT_YEAR_OPTIONS } from '../constants';

interface ClearMonthLogsModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  isClearing: boolean;
  selectedMonth: number;
  selectedYear: number;
  onMonthChange: (month: number) => void;
  onYearChange: (year: number) => void;
}

export function ClearMonthLogsModal({
  open,
  onCancel,
  onConfirm,
  isClearing,
  selectedMonth,
  selectedYear,
  onMonthChange,
  onYearChange,
}: ClearMonthLogsModalProps) {
  const monthLabel = new Date(selectedYear, selectedMonth - 1).toLocaleString('default', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <Modal
      title={
        <div className="flex items-center gap-2 text-rose-600 font-bold">
          <Trash2 size={18} />
          <span>Clear 1 Month of Invoice Audit Logs</span>
        </div>
      }
      open={open}
      onCancel={onCancel}
      onOk={onConfirm}
      okText="Clear Month"
      okButtonProps={{ danger: true, loading: isClearing }}
      cancelButtonProps={{ disabled: isClearing }}>
      <div className="flex flex-col gap-3 py-2 text-sm text-slate-600">
        <p className="m-0">
          Select the specific <strong>1 month</strong> of invoice audit logs you wish to permanently
          clear. All other months remain untouched, ensuring you never lose all 3 months of logs
          and keeping the other 2 months safely in the system.
        </p>
        <Form layout="vertical" className="bg-slate-50 p-3 rounded-xl border border-slate-200">
          <Row gutter={[12, 0]}>
            <Col xs={24} sm={12}>
              <Form.Item label="Month" style={{ marginBottom: 4 }}>
                <Select
                  value={selectedMonth}
                  onChange={(val) => onMonthChange(val)}
                  options={AUDIT_MONTH_NAMES.map((month, index) => ({
                    value: index + 1,
                    label: month,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Year" style={{ marginBottom: 4 }}>
                <Select
                  value={selectedYear}
                  onChange={(val) => onYearChange(val)}
                  options={AUDIT_YEAR_OPTIONS.map((year) => ({
                    value: year,
                    label: String(year),
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
        <Alert
          type="warning"
          showIcon
          icon={<AlertTriangle size={15} />}
          message={
            <span className="text-xs">
              <strong>Safety note:</strong> This action permanently purges only logs matching{' '}
              <strong>{monthLabel}</strong>. Logs outside this month will NOT be affected.
            </span>
          }
        />
      </div>
    </Modal>
  );
}
