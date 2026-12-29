import { useMemo } from 'react';
import type { DeductionItem, EarningsItem, SalarySlipData } from '../types';
import { isIncomeTaxTdsName } from '../utils/deductions';

interface UseSalaryBreakdownParams {
  formData: SalarySlipData;
  setFormData: React.Dispatch<React.SetStateAction<SalarySlipData>>;
  isCtcManualOverride: boolean;
  setDeductIncomeTax: (enabled: boolean) => void;
}

export function useSalaryBreakdown({
  formData,
  setFormData,
  isCtcManualOverride,
  setDeductIncomeTax,
}: UseSalaryBreakdownParams) {
  const updateEarning = (index: number, field: keyof EarningsItem, value: string | number) => {
    const updatedValue = field === 'amount' ? Number(value || 0) : value;
    setFormData((prev) => {
      const earnings = prev.earnings.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: updatedValue } : item
      );
      const isBasicItem =
        prev.earnings[index]?.name.toLowerCase().includes('basic') ||
        prev.earnings[index]?.name.toLowerCase().includes('base') ||
        index === 0;
      let baseSalary = prev.baseSalary;

      if (isBasicItem && field === 'amount') {
        baseSalary = Number(updatedValue) === 0 ? '' : Number(updatedValue);
        const hraIndex = earnings.findIndex(
          (item) =>
            item.name.toLowerCase().includes('hra') ||
            item.name.toLowerCase().includes('house rent')
        );
        const hraAmount = Number(updatedValue) > 0 ? Math.round(Number(updatedValue) * 0.5) : 0;
        if (hraIndex !== -1) earnings[hraIndex] = { ...earnings[hraIndex], amount: hraAmount };
        else if (hraAmount > 0)
          earnings.push({ name: 'House Rent Allowance (HRA)', amount: hraAmount });
      }

      const earningsTotal = earnings.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
      const multiplier =
        prev.payCycle === 'Weekly'
          ? 52
          : prev.payCycle === 'Bi-Weekly'
            ? 26
            : prev.payCycle === 'Semi-Monthly'
              ? 24
              : 12;
      const totalCompensation =
        !isCtcManualOverride && earningsTotal > 0
          ? earningsTotal * multiplier
          : prev.totalCompensation;

      return { ...prev, baseSalary, earnings, totalCompensation };
    });
  };

  const updateDeduction = (index: number, field: keyof DeductionItem, value: string | number) => {
    const updatedValue = field === 'amount' ? Number(value || 0) : value;
    const targetItem = formData.deductions[index];
    if (targetItem && isIncomeTaxTdsName(targetItem.name) && field === 'amount') {
      setDeductIncomeTax(Number(updatedValue) > 0);
    }
    setFormData((prev) => ({
      ...prev,
      deductions: prev.deductions.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: updatedValue } : item
      ),
    }));
  };

  const addEarning = () =>
    setFormData((prev) => ({ ...prev, earnings: [...prev.earnings, { name: '', amount: 0 }] }));
  const removeEarning = (index: number) =>
    setFormData((prev) => ({ ...prev, earnings: prev.earnings.filter((_, i) => i !== index) }));
  const addDeduction = () =>
    setFormData((prev) => ({ ...prev, deductions: [...prev.deductions, { name: '', amount: 0 }] }));
  const removeDeduction = (index: number) =>
    setFormData((prev) => ({ ...prev, deductions: prev.deductions.filter((_, i) => i !== index) }));

  const totalEarnings = useMemo(
    () => formData.earnings.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [formData.earnings]
  );
  const totalDeductions = useMemo(
    () => formData.deductions.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [formData.deductions]
  );

  return {
    updateEarning,
    updateDeduction,
    addEarning,
    removeEarning,
    addDeduction,
    removeDeduction,
    totalEarnings,
    totalDeductions,
    netSalary: totalEarnings - totalDeductions,
  };
}
