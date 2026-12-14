/**
 * Storage-backed payroll slip-number helpers.
 *
 * The pure parsing / generation rules live in `src/domain/payroll/slipNumber.ts`
 * (domain must stay free of `localStorage`); this module only adds the
 * localStorage-backed override layer on top of them.
 */
import {
  formatEmployeeCode,
  getSlipRecordIdentity,
  normalizeToDashedSlipNumber,
  resolveSlipNumberFromRecord,
} from '@/domain/payroll/slipNumber';

export {
  extractSlipNoFromText,
  extractSlipSeqFromText,
  formatEmployeeCode,
  generateSlipNumber,
  normalizeToDashedSlipNumber,
  parseSlipNumber,
} from '@/domain/payroll/slipNumber';
export type {
  ParsedSlipNumber,
  SlipRecordIdentity,
  SlipRecordLike,
} from '@/domain/payroll/slipNumber';

/** localStorage key under which per-slip number overrides are persisted. */
export const PAYROLL_SLIP_NO_STORAGE_KEY = 'aether_erp_payroll_slip_no_overrides';

/** Retrieves all stored slip number overrides from localStorage. */
export const getPayrollSlipNoOverrides = (): Record<string, string> => {
  try {
    const raw = localStorage.getItem(PAYROLL_SLIP_NO_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
};

/** Saves a slip number override for a given key in localStorage. */
export const setPayrollSlipNoOverride = (key: string | number, slipNo: string) => {
  if (!key || !slipNo) return;
  try {
    const current = getPayrollSlipNoOverrides();
    current[String(key)] = String(slipNo).trim();
    localStorage.setItem(PAYROLL_SLIP_NO_STORAGE_KEY, JSON.stringify(current));
  } catch (e) {
    console.warn('Failed to save payroll slip number override:', e);
  }
};

export interface SaveSlipNumberOptions {
  id?: string | number;
  empCode?: string | number | null;
  userId?: string | number | null;
  monthYear?: string | null;
  month?: number | string | null;
  year?: number | string | null;
}

/**
 * Helper to save slip number under multiple lookup keys
 * (id, empCode_monthYear, userId_monthYear, empCode_MM_YY).
 */
export const saveSlipNumberOverrides = (slipNo: string, options: SaveSlipNumberOptions) => {
  if (!slipNo) return;
  const cleanSlipNo = String(slipNo).trim();
  if (options.id) {
    setPayrollSlipNoOverride(String(options.id), cleanSlipNo);
  }
  const cleanCode = options.empCode ? formatEmployeeCode(options.empCode) : '';
  const my = options.monthYear ? String(options.monthYear).trim() : '';
  if (cleanCode && my) {
    setPayrollSlipNoOverride(`${cleanCode}_${my}`, cleanSlipNo);
    setPayrollSlipNoOverride(`${cleanCode}_${my.toUpperCase()}`, cleanSlipNo);
  }
  if (options.userId && my) {
    setPayrollSlipNoOverride(`${options.userId}_${my}`, cleanSlipNo);
    setPayrollSlipNoOverride(`${options.userId}_${my.toUpperCase()}`, cleanSlipNo);
  }
  if (options.month && options.year) {
    const mStr = String(options.month).padStart(2, '0');
    const yStr = String(options.year).slice(-2);
    if (cleanCode) {
      setPayrollSlipNoOverride(`${cleanCode}_${mStr}_${yStr}`, cleanSlipNo);
    }
  }
};

/**
 * Resolves the payslip number for a salary slip record, prioritizing:
 * 1. Saved localStorage override by slip ID, empCode_monthYear, or userId_monthYear.
 * 2. Serialized `[SLIP_NO: ...]` / `[SLIP_SEQ: ...]` in remarks or hr_note.
 * 3. Explicit sequence and direct slip-number fields on the record.
 * 4. The dynamic fallback sequence passed by the caller, or 1.
 */
export const extractSlipNumber = (item: unknown, fallbackSequence?: number): string => {
  if (!item || typeof item !== 'object') return '';

  const source = item as Record<string, unknown>;
  const id = source.id ?? source.salary_slip_id ?? source.slip_id;
  const { employeeCode, monthYear } = getSlipRecordIdentity(item);

  const overrides = getPayrollSlipNoOverrides();
  if (id !== undefined && id !== null && id !== '' && overrides[String(id)]) {
    return normalizeToDashedSlipNumber(overrides[String(id)]);
  }
  if (employeeCode && monthYear) {
    const key = `${employeeCode}_${monthYear}`;
    if (overrides[key]) return normalizeToDashedSlipNumber(overrides[key]);
    if (overrides[key.toUpperCase()]) {
      return normalizeToDashedSlipNumber(overrides[key.toUpperCase()]);
    }
  }
  const uId = source.user_id ?? source.userId;
  if (uId && monthYear) {
    const key = `${uId}_${monthYear}`;
    if (overrides[key]) return normalizeToDashedSlipNumber(overrides[key]);
    if (overrides[key.toUpperCase()]) {
      return normalizeToDashedSlipNumber(overrides[key.toUpperCase()]);
    }
  }

  return resolveSlipNumberFromRecord(item, fallbackSequence);
};
