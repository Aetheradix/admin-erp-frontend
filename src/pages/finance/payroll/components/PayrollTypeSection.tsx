import type { Dispatch, SetStateAction } from 'react';
import { Card, Segmented } from 'antd';
import type { PayrollTypeOption, SalarySlipData } from '../types';
import { PayrollAdjustmentFields } from './PayrollAdjustmentFields';

interface PayrollTypeSectionProps {
  formData: SalarySlipData;
  updateField: (field: keyof SalarySlipData, value: unknown) => void;
  setFormData: Dispatch<SetStateAction<SalarySlipData>>;
}

export function PayrollTypeSection({
  formData,
  updateField,
  setFormData,
}: PayrollTypeSectionProps) {
  return (
    <>
      {/* Payroll Type Banner */}
      <Card size="small" style={{ borderRadius: 12, background: '#F8FAFC' }}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
              Payroll Type
            </span>
            <span className="text-xs text-slate-500">
              Choose standard recurring cycle payroll or an adjustment to rectify past mistakes.
            </span>
          </div>

          <Segmented
            value={formData.payrollType || 'Regular'}
            options={[
              { label: 'Regular Payroll', value: 'Regular' },
              { label: 'Payroll with Adjustments', value: 'Adjustment' },
            ]}
            onChange={(val) => {
              const nextType = val as PayrollTypeOption;
              updateField('payrollType', nextType);
              if (nextType === 'Adjustment' && !formData.adjustmentType) {
                updateField('adjustmentType', 'Salary Rate Discrepancy');
              }
            }}
          />
        </div>

        <PayrollAdjustmentFields
          formData={formData}
          updateField={updateField}
          setFormData={setFormData}
        />
      </Card>
    </>
  );
}
