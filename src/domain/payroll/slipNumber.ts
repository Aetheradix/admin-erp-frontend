/**
 * Pure payslip-number parsing / generation rules.
 *
 * Domain layer: no React, no fetch, no localStorage — everything here is a
 * pure function of its arguments so it stays unit-testable without a DOM.
 * Storage-backed lookup (localStorage overrides) lives in `src/utils/payroll.ts`.
 */

const MONTH_NAMES = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
  'OCTOBER',
  'NOVEMBER',
  'DECEMBER',
] as const;

/** Loose shape accepted by the record-driven helpers (raw DB rows). */
export type SlipRecordLike = Record<string, unknown>;

/**
 * Formats an employee code to preserve and clean its actual identifier
 * (e.g. 'EMP1', 'X001').
 * - Preserves letter prefixes like 'EMP' or 'X' (e.g., 'EMP1', 'X001', 'EMP001').
 * - Strips old legacy wrapper prefixes like 'SLIP-'.
 * - Removes internal hyphens/spaces/underscores (e.g., 'EMP-1' -> 'EMP1').
 * - If purely numeric digits (e.g. '1', '2', '001'), prefixes with 'EMP'.
 */
export const formatEmployeeCode = (employeeCode?: string | number | null): string => {
  if (employeeCode === undefined || employeeCode === null) return '';
  const str = String(employeeCode).trim();
  if (!str) return '';

  const withoutLegacyPrefix = str.replace(/^SLIP[-_]?/i, '').trim();
  const cleaned = withoutLegacyPrefix.replace(/[-_\s]+/g, '');

  return cleaned.toUpperCase();
};

/**
 * Extracts a slip number tagged in text (e.g. remarks or hr_note:
 * '[SLIP_NO: EMP11026007]').
 */
export const extractSlipNoFromText = (text?: string | null): string | null => {
  if (!text || typeof text !== 'string') return null;
  const matches = [...text.matchAll(/\[SLIP_NO:\s*([^\]|]+)\]/gi)];
  if (matches.length > 0) {
    return matches[matches.length - 1][1].trim();
  }
  return null;
};

/**
 * Extracts a sequence number tagged in text (e.g. remarks or hr_note: '[SLIP_SEQ: 7]').
 */
export const extractSlipSeqFromText = (text?: string | null): number | null => {
  if (!text || typeof text !== 'string') return null;
  const matches = [...text.matchAll(/\[SLIP_SEQ:\s*(\d+)\]/gi)];
  if (matches.length > 0) {
    return parseInt(matches[matches.length - 1][1], 10);
  }
  return null;
};

export interface ParsedSlipNumber {
  employeeCode: string;
  month: string;
  year: string;
  slipNo: string;
  sequence: number;
}

/**
 * Parses a payslip number formatted as <EMPLOYEE_CODE><MM><YY><SLIP_NO>
 * e.g., 'EMP10926001' -> { employeeCode: 'EMP1', month: '09', year: '26', slipNo: '001', sequence: 1 }
 * Also supports optional separator formats and legacy 'SLIP-...' numbers.
 */
export const parseSlipNumber = (slipNumber?: string | null): ParsedSlipNumber | null => {
  if (!slipNumber) return null;
  const trimmed = String(slipNumber).trim();
  if (!trimmed) return null;

  // 0. Check if embedded in tags e.g. [SLIP_NO: EMP11026007]
  const tagSlip = extractSlipNoFromText(trimmed);
  if (tagSlip && tagSlip !== trimmed) {
    return parseSlipNumber(tagSlip);
  }

  // 1. Hyphen or underscore separated format: 'EMP1-0926001', 'X001-0926001'
  const separatorMatch = trimmed.match(/^([A-Za-z0-9_-]+)[-_](\d{2})(\d{2})(\d{3,})$/);
  if (separatorMatch) {
    return {
      employeeCode: formatEmployeeCode(separatorMatch[1]),
      month: separatorMatch[2],
      year: separatorMatch[3],
      slipNo: separatorMatch[4],
      sequence: parseInt(separatorMatch[4], 10),
    };
  }

  // 2. Direct concatenated format: 'EMP10926001', 'X0010725007'
  const directMatch = trimmed.match(/^([A-Za-z0-9]+?)(\d{2})(\d{2})(\d{3})$/);
  if (directMatch) {
    return {
      employeeCode: formatEmployeeCode(directMatch[1]),
      month: directMatch[2],
      year: directMatch[3],
      slipNo: directMatch[4],
      sequence: parseInt(directMatch[4], 10),
    };
  }

  // 3. Fallback for legacy format: SLIP-<EMP_CODE>-<YYYY><MM>
  const legacyMatch = trimmed.match(/^SLIP[-_]?([A-Za-z0-9_-]+)[-_](\d{4})(\d{2})$/i);
  if (legacyMatch) {
    return {
      employeeCode: formatEmployeeCode(legacyMatch[1]),
      month: legacyMatch[3],
      year: legacyMatch[2].slice(-2),
      slipNo: '001',
      sequence: 1,
    };
  }

  // 4. Standalone sequence digits e.g. '007', '7', '42'
  if (/^\d{1,4}$/.test(trimmed)) {
    const seq = parseInt(trimmed, 10);
    return {
      employeeCode: '',
      month: '',
      year: '',
      slipNo: String(seq).padStart(3, '0'),
      sequence: seq,
    };
  }

  return null;
};

/**
 * Generates a payslip number: <EMPLOYEE_CODE>-<MM><YY><SLIP_NO>
 * e.g. EMP1-1026001 (EMP1, October 2026, sequence 001).
 */
export const generateSlipNumber = (
  employeeCode?: string | number | null,
  monthYearStr?: string | null,
  slipSequence: number | string = 1
): string => {
  if (employeeCode === undefined || employeeCode === null || String(employeeCode).trim() === '') {
    return '';
  }

  const cleanEmpCode = formatEmployeeCode(employeeCode);
  if (!cleanEmpCode) return '';

  const parts = String(monthYearStr || '')
    .trim()
    .split(/[\s/-]+/)
    .filter(Boolean);

  // 1. Dynamic fallback to the current system date
  const now = new Date();
  let year = now.getFullYear();
  let monthVal = now.getMonth() + 1;

  // 2. Parse selected year and month dynamically from input
  for (const part of parts) {
    const num = Number(part);
    if (!Number.isNaN(num)) {
      if (num >= 1900 && num <= 2100) {
        year = num;
      } else if (num >= 1 && num <= 12) {
        monthVal = num;
      }
    } else {
      const upper = part.toUpperCase();
      const idx = MONTH_NAMES.findIndex((m) => m === upper || m.startsWith(upper.slice(0, 3)));
      if (idx !== -1) {
        monthVal = idx + 1;
      }
    }
  }

  const mm = String(monthVal).padStart(2, '0');
  const yy = String(year).slice(-2);
  const seqNum = Number(slipSequence) || 1;
  const seqStr = String(seqNum).padStart(3, '0');

  return `${cleanEmpCode}-${mm}${yy}${seqStr}`;
};

/**
 * Normalizes any payslip number string to <EMPLOYEE_CODE>-<MM><YY><SLIP_NO>.
 * e.g. 'EMP11026001' -> 'EMP1-1026001'
 */
export const normalizeToDashedSlipNumber = (slipNumber?: string | null): string => {
  if (!slipNumber) return '';
  const trimmed = String(slipNumber).trim();
  if (!trimmed) return '';

  const parsed = parseSlipNumber(trimmed);
  if (parsed && parsed.employeeCode && parsed.month && parsed.year && parsed.slipNo) {
    return `${parsed.employeeCode}-${parsed.month}${parsed.year}${parsed.slipNo}`;
  }
  return trimmed;
};

export interface SlipRecordIdentity {
  /** Cleaned employee code (uppercased, separators stripped) — may be ''. */
  employeeCode: string;
  /** "SEPTEMBER 2026"-style label derived from the record's period fields. */
  monthYear: string;
}

/**
 * Derives the two lookup keys (employee code + pay period label) that both the
 * record resolver and the storage-backed override lookup need.
 */
export const getSlipRecordIdentity = (item: unknown): SlipRecordIdentity => {
  if (!item || typeof item !== 'object') return { employeeCode: '', monthYear: '' };

  const source = item as SlipRecordLike;
  const read = (key: string): unknown => source[key];

  const rawEmpCode =
    read('employee_code') ??
    read('employeeCode') ??
    read('employee_id') ??
    read('employeeId') ??
    read('user_id') ??
    read('userId') ??
    '';

  let monthYear = String(read('monthYear') || read('month_year') || read('date') || '').trim();
  const periodMonth = read('pay_period_month');
  const periodYear = read('pay_period_year');
  if (!monthYear && periodMonth && periodYear) {
    const mIdx = Number(periodMonth) - 1;
    const mName = Number.isInteger(mIdx) && mIdx >= 0 && mIdx < MONTH_NAMES.length ? MONTH_NAMES[mIdx] : '';
    if (mName) {
      monthYear = `${mName} ${periodYear}`;
    }
  }

  return {
    employeeCode: formatEmployeeCode(
      typeof rawEmpCode === 'string' || typeof rawEmpCode === 'number' ? rawEmpCode : ''
    ),
    monthYear,
  };
};

/**
 * Resolves the payslip number for a salary slip record from its own fields
 * (serialized `[SLIP_NO: ...]` tags, explicit sequence fields, direct values)
 * — i.e. everything that does NOT require stored overrides.
 *
 * @returns the resolved dashed slip number, or '' when nothing usable is found.
 */
export const resolveSlipNumberFromRecord = (item: unknown, fallbackSequence?: number): string => {
  if (!item || typeof item !== 'object') return '';

  const source = item as SlipRecordLike;
  const read = (key: string): unknown => source[key];
  const { employeeCode: cleanEmpCode, monthYear: monthYearStr } = getSlipRecordIdentity(item);

  // 1. Serialized tag in remarks or hr_note (the primary persistence layer)
  const tagSlip =
    extractSlipNoFromText(asString(read('remarks'))) ||
    extractSlipNoFromText(asString(read('hr_note'))) ||
    extractSlipNoFromText(asString(read('hrNote')));
  if (tagSlip) return normalizeToDashedSlipNumber(tagSlip);

  // 2. Serialized sequence in remarks or hr_note
  const tagSeq =
    extractSlipSeqFromText(asString(read('remarks'))) ||
    extractSlipSeqFromText(asString(read('hr_note'))) ||
    extractSlipSeqFromText(asString(read('hrNote')));
  if (tagSeq && tagSeq > 0) {
    return generateSlipNumber(cleanEmpCode || 'EMP1', monthYearStr, tagSeq);
  }

  // 3. Explicit sequence fields on the record
  const explicitSeq = Number(read('slip_sequence') || read('slipSequence') || read('sequence') || 0);
  if (explicitSeq && explicitSeq > 0) {
    return generateSlipNumber(cleanEmpCode || 'EMP1', monthYearStr, explicitSeq);
  }

  // 4. Direct slip-number fields on the record
  const candidateSlip =
    read('paySlipNo') ||
    read('pay_slip_no') ||
    read('payslipNo') ||
    read('payslip_no') ||
    read('slipNo') ||
    read('slip_no') ||
    read('pay_slip_number') ||
    read('payslip_number') ||
    read('salary_slip_no') ||
    read('salary_slip_number');

  if (
    candidateSlip &&
    String(candidateSlip).trim() !== '' &&
    String(candidateSlip).trim() !== 'null'
  ) {
    const trimmedCandidate = String(candidateSlip).trim();
    // A candidate that defaulted to 001 loses to a distinct sequential fallback (>1)
    // so not everyone ends up with 001.
    if (fallbackSequence && fallbackSequence > 1 && trimmedCandidate.endsWith('001')) {
      return generateSlipNumber(cleanEmpCode || 'EMP1', monthYearStr, fallbackSequence);
    }
    return normalizeToDashedSlipNumber(trimmedCandidate);
  }

  // 5. Final fallback sequence (e.g. index in the table) or default 1
  const effectiveSeq = fallbackSequence && fallbackSequence > 0 ? fallbackSequence : 1;
  return generateSlipNumber(cleanEmpCode || 'EMP1', monthYearStr, effectiveSeq);
};

const asString = (value: unknown): string | null =>
  typeof value === 'string' ? value : value == null ? null : String(value);
