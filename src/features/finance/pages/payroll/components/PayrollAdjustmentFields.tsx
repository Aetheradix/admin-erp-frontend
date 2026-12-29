import type { Dispatch, SetStateAction } from 'react';
import { Button, Col, Form, Input as AntInput, InputNumber, Row, Select, Space } from 'antd';
import type { SalarySlipData } from '../types';

interface PayrollAdjustmentFieldsProps {
  formData: SalarySlipData;
  updateField: (field: keyof SalarySlipData, value: unknown) => void;
  setFormData: Dispatch<SetStateAction<SalarySlipData>>;
}

export function PayrollAdjustmentFields({
  formData,
  updateField,
  setFormData,
}: PayrollAdjustmentFieldsProps) {
  return (
    <>
      {formData.payrollType === 'Adjustment' && (
        <div className="mt-4 pt-4 border-t border-slate-200/80">
          <Row gutter={[12, 4]}>
            <Col xs={24} md={8}>
              <Form.Item label="Adjustment Type" required>
                <Select
                  value={formData.adjustmentType || 'wrong_rate'}
                  onChange={(val) => updateField('adjustmentType', val)}
                  options={[
                    { value: 'wrong_rate', label: 'Wrong Rate / Arrears (wrong_rate)' },
                    {
                      value: 'tax_correction',
                      label: 'Tax Deducted Discrepancy / Refund (tax_correction)',
                    },
                    {
                      value: 'overpayment',
                      label: 'Clawback / Overpayment Recovery (overpayment)',
                    },
                    { value: 'underpayment', label: 'Underpayment (underpayment)' },
                    { value: 'arrears', label: 'Arrears Payment (arrears)' },
                    { value: 'other', label: 'Other Past Correction (other)' },
                  ]}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item
                label="Adjustment Amount (₹)"
                required
                extra="Positive adds to gross, negative recovers overpayment.">
                <InputNumber
                  style={{ width: '100%' }}
                  prefix="₹"
                  value={formData.adjustmentAmount ?? null}
                  onChange={(val) => updateField('adjustmentAmount', Number(val || 0))}
                  placeholder="e.g. 10000 or -5000"
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item label="Reference Period">
                <AntInput
                  value={formData.referencePeriod || formData.referencedPeriod || ''}
                  onChange={(e) => {
                    updateField('referencePeriod', e.target.value);
                    updateField('referencedPeriod', e.target.value);
                  }}
                  placeholder="e.g. April 2026 or Cycle #1"
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={16}>
              <Form.Item label="Adjustment Reason (Audit Log)" required>
                <AntInput
                  value={formData.adjustmentReason || formData.adjustmentNotes || ''}
                  onChange={(e) => {
                    updateField('adjustmentReason', e.target.value);
                    updateField('adjustmentNotes', e.target.value);
                  }}
                  placeholder="e.g. Corrected past basic salary underpayment from April cycle"
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item label="Reference Slip ID (Optional)">
                <AntInput
                  type="number"
                  value={formData.referenceSalarySlipId || ''}
                  onChange={(e) => updateField('referenceSalarySlipId', e.target.value)}
                  placeholder="e.g. 32"
                  className="font-mono"
                />
              </Form.Item>
            </Col>
          </Row>

          <Space size={8} wrap className="pt-1">
            <span className="text-slate-500 font-semibold text-[11px]">
              Quick Apply to Slip Breakdown:
            </span>
            <Button
              size="small"
              onClick={() => {
                const amt = Math.abs(formData.adjustmentAmount || 10000);
                updateField('adjustmentAmount', amt);
                updateField('adjustmentType', 'wrong_rate');
                setFormData((prev) => ({
                  ...prev,
                  earnings: [
                    ...prev.earnings,
                    {
                      name: `Arrears Adjustment (${prev.referencePeriod || prev.referencedPeriod || 'Past Cycle'})`,
                      amount: amt,
                    },
                  ],
                }));
              }}>
              + Add Arrears Earning (+₹
              {Math.abs(formData.adjustmentAmount || 10000).toLocaleString('en-IN')})
            </Button>
            <Button
              size="small"
              onClick={() => {
                const amt = Math.abs(formData.adjustmentAmount || 1500);
                updateField('adjustmentType', 'tax_correction');
                setFormData((prev) => ({
                  ...prev,
                  deductions: [
                    ...prev.deductions,
                    {
                      name: `TDS Correction (${prev.referencePeriod || prev.referencedPeriod || 'Past Cycle'})`,
                      amount: amt,
                    },
                  ],
                }));
              }}>
              + Add Tax Correction
            </Button>
            <Button
              size="small"
              onClick={() => {
                const amt = Math.abs(formData.adjustmentAmount || 5000);
                updateField('adjustmentAmount', -amt);
                updateField('adjustmentType', 'overpayment');
                setFormData((prev) => ({
                  ...prev,
                  deductions: [
                    ...prev.deductions,
                    {
                      name: `Overpayment Clawback (${prev.referencePeriod || prev.referencedPeriod || 'Past Cycle'})`,
                      amount: amt,
                    },
                  ],
                }));
              }}>
              + Add Clawback Recovery (-₹
              {Math.abs(formData.adjustmentAmount || 5000).toLocaleString('en-IN')})
            </Button>
          </Space>
        </div>
      )}
    </>
  );
}
