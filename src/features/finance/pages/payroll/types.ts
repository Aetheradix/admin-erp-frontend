export interface EarningsItem {
  name: string;
  amount: number;
}

export interface DeductionItem {
  name: string;
  amount: number;
}

export type PayCycleOption = 'Monthly' | 'Semi-Monthly' | 'Bi-Weekly' | 'Weekly' | 'Custom';
export type PayrollTypeOption = 'Regular' | 'Adjustment';

export interface SalarySlipData {
  monthYear: string;
  paySlipNo: string;
  payPeriod: string;
  payCycle?: PayCycleOption;
  payrollType?: PayrollTypeOption;
  adjustmentType?: string;
  adjustmentAmount?: number;
  adjustmentReason?: string;
  referencedPeriod?: string;
  referencePeriod?: string;
  referenceSalarySlipId?: number | string;
  adjustmentNotes?: string;
  cyclePart?: number;
  customStartDate?: string;
  customEndDate?: string;

  companyName: string;
  companyAddress: string;
  department?: string | null;

  userId: number | string; // ID of logged-in user creating the slip
  employeeId: number | string; // ID of selected employee
  employeeName: string;
  position: string;
  accountNumber: string;
  baseSalary?: number | string;
  totalCompensation?: number | string;
  taxRegime?: 'New Regime' | 'Old Regime';
  panNumber?: string;
  total?: number;
  netSalary?: number;

  paidDays: number;
  lopDays: number;

  generatedOn: string;

  earnings: EarningsItem[];
  deductions: DeductionItem[];

  authorizedSignatory: string;
  signatoryRole: string;

  hrNote: string;
  paymentStatus?: string;
}

export interface SalarySlipFormProps {
  initialValues?: Record<string, any> | PayrollRecord;
  isEditing?: boolean;
  onClose: () => void;
  onCreate: (data: any) => Promise<void>;
  fetchUsers?: (query?: string) => Promise<any[]>;
}

export interface SectionTitleProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

export interface BreakdownItem {
  name: string;
  amount: number;
}

export interface PayrollRecord {
  id: number | string;
  userId?: number | string;
  employeeCode?: string;
  department?: string;
  paymentStatus?: string;
  base: number;
  bonus: number;
  total: number;
  date: string;
  monthYear?: string;
  month_year?: string;
  paySlipNo?: string;
  pay_slip_no?: string;
  payPeriod?: string;
  pay_period?: string;
  payrollType?: 'Regular' | 'Adjustment';
  adjustmentType?: string;
  payCycle?: string;
  taxRegime?: string;
  panNumber?: string;
  pan_number?: string;
  pan?: string;
  totalCompensation?: number;
  referencedPeriod?: string;
  companyName?: string;
  company_name?: string;
  companyAddress?: string;
  company_address?: string;
  employeeId: number | string;
  employeeName: string;
  position: string;
  accountNumber?: string;
  account_number?: string;
  bankAccountNumber?: string;
  bank_account_number?: string;
  paidDays: number;
  lopDays: number;
  generatedOn?: string;
  createdBy?: string;
  created_by_username?: string;
  earnings: Array<{ name: string; amount: number }>;
  deductions: Array<{ name: string; amount: number }>;
  authorizedSignatory?: string;
  signatoryRole?: string;
  hrNote?: string;
  payPeriodMonth?: number;
  payPeriodYear?: number;
  rawRecord?: Record<string, any>;
  isVoid?: boolean;
  voidReason?: string;
  voidNotes?: string;
  voidedAt?: string;
  voidedBy?: string;
}

export interface SalarySlipFormData {
  employeeId: number | string;
  userId?: number | string;
  employeeName: string;
  position?: string;
  monthYear: string;
  payPeriod: string;
  paySlipNo: string;
  accountNumber: string;
  paidDays: number | string;
  lopDays?: number | string;
  basePay?: number;
  bonusPay?: number;
  earnings: BreakdownItem[];
  deductions: BreakdownItem[];
  authorizedSignatory: string;
  signatoryRole: string;
  hrNote: string;
}

export interface PayrollStats {
  totalPayroll: number;
  totalBasePay: number;
  totalBonus: number;
  recordCount: number;
}
