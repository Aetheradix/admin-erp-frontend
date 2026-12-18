export const INVOICE_NUMBERS_PER_LETTER = 99;
export const MAX_INVOICE_LETTER_CODES = 26 + 26 * 26 + 26 * 26 * 26; // A..Z (26) + AA..ZZ (676) + AAA..ZZZ (17576) = 18,278
export const MAX_INVOICE_SEQUENCE = MAX_INVOICE_LETTER_CODES * INVOICE_NUMBERS_PER_LETTER; // ZZZ099 = 1,809,522

export interface ParsedInvoiceSequence {
  yy: string;
  mm: string;
  letters: string;
  num: number;
  seqIndex: number;
}

/**
 * Converts a 0-based letter index (0..18277) into A..Z, AA..ZZ, AAA..ZZZ.
 */
export function letterIndexToCode(letterIndex: number): string {
  if (!Number.isInteger(letterIndex) || letterIndex < 0 || letterIndex >= MAX_INVOICE_LETTER_CODES) {
    throw new Error('Invoice letter index out of range (A to ZZZ).');
  }

  let n = letterIndex;
  let code = '';
  while (n >= 0) {
    code = String.fromCharCode(65 + (n % 26)) + code;
    n = Math.floor(n / 26) - 1;
  }
  return code;
}

/**
 * Converts a 1..3 uppercase letter code ('A'..'ZZZ') into a 0-based index (0..18277).
 */
export function codeToLetterIndex(rawCode: string): number {
  const code = String(rawCode || '')
    .trim()
    .toUpperCase();
  if (!/^[A-Z]{1,3}$/.test(code)) return -1;

  let idx = 0;
  for (let i = 0; i < code.length; i++) {
    idx = idx * 26 + (code.charCodeAt(i) - 64);
  }
  return idx - 1;
}

/**
 * Encodes a 1-based global sequence (1..1,809,522) into 'A001'..'ZZZ099'.
 */
export function encodeInvoiceSuffix(seqIndex: number): string {
  if (!Number.isInteger(seqIndex) || seqIndex < 1 || seqIndex > MAX_INVOICE_SEQUENCE) {
    throw new Error('Invoice sequence exceeds maximum allowed limit (ZZZ099).');
  }

  const zeroBased = seqIndex - 1;
  const letterIdx = Math.floor(zeroBased / INVOICE_NUMBERS_PER_LETTER);
  const numPart = (zeroBased % INVOICE_NUMBERS_PER_LETTER) + 1;
  return `${letterIndexToCode(letterIdx)}${String(numPart).padStart(3, '0')}`;
}

/**
 * Parses `INV<YY><MM><LETTERS><001-099>` (e.g. `INV2612A001`, up to `ZZZ099`).
 */
export function parseInvoiceNumberSequence(rawId: string): ParsedInvoiceSequence | null {
  const trimmed = String(rawId || '').trim().toUpperCase();
  const match = trimmed.match(/^INV(\d{2})(\d{2})([A-Z]{1,3})(\d{3})$/);
  if (!match) return null;

  const [, yy, mm, letters, numStr] = match;
  const num = parseInt(numStr, 10);
  if (Number.isNaN(num) || num < 1 || num > INVOICE_NUMBERS_PER_LETTER) {
    return null;
  }

  const letterIdx = codeToLetterIndex(letters);
  if (letterIdx < 0 || letterIdx >= MAX_INVOICE_LETTER_CODES) {
    return null;
  }

  const seqIndex = letterIdx * INVOICE_NUMBERS_PER_LETTER + num;
  if (seqIndex < 1 || seqIndex > MAX_INVOICE_SEQUENCE) {
    return null;
  }

  return { yy, mm, letters, num, seqIndex };
}

export function formatInvoiceDatePrefix(targetDate?: string): string {
  let dateObj = new Date();
  if (targetDate) {
    const isoMatch = String(targetDate).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return `INV${isoMatch[1].slice(-2)}${isoMatch[2]}`;
    }
    const parsed = new Date(targetDate);
    if (!Number.isNaN(parsed.getTime())) {
      dateObj = parsed;
    }
  }
  const yy = String(dateObj.getFullYear()).slice(-2);
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  return `INV${yy}${mm}`;
}

export function validateInvoiceNumberFormat(rawId: string, isEditing = false): string | null {
  const trimmed = String(rawId || '').trim();
  if (!trimmed) {
    return 'Invoice number is required.';
  }

  // Always allow existing legacy numbers untouched when editing an older record
  if (isEditing && /^INV(?:\d{4}-\d{1,4}|-\d{4}-\d{1,4})$/i.test(trimmed)) {
    return null;
  }

  if (!parseInvoiceNumberSequence(trimmed)) {
    return 'Format must be INV<YY><MM><A-ZZZ><001-099> (e.g. INV2612A001, max ZZZ099).';
  }

  return null;
}

export function sanitizeInvoiceNumberValue(raw: string, fallbackDate?: string): string {
  const trimmed = String(raw || '').trim().toUpperCase();
  const prefix = formatInvoiceDatePrefix(fallbackDate);

  if (!trimmed) {
    return `${prefix}A001`;
  }

  // Normalize valid INV<YY><MM><A-ZZZ><1..99> (padding 1-2 digits up to 3 digits if typed cleanly)
  const looseMatch = trimmed.match(/^(INV\d{4})([A-Z]{1,3})(\d{1,3})$/);
  if (looseMatch) {
    const num = parseInt(looseMatch[3], 10);
    if (!Number.isNaN(num) && num >= 1 && num <= INVOICE_NUMBERS_PER_LETTER) {
      return `${looseMatch[1]}${looseMatch[2]}${String(num).padStart(3, '0')}`;
    }
  }

  return trimmed;
}

export function generateNextInvoiceNumberFromList(
  existingInvoices: Array<{ id?: string; invoice_number?: string; invoiceNumber?: string }> = [],
  targetDate?: string
): { nextInvoiceNumber: string; limitReached: boolean } {
  const prefix = formatInvoiceDatePrefix(targetDate);
  const usedGlobal = new Set<number>();
  let maxSeq = 0;

  for (const inv of existingInvoices) {
    const rawId = String(inv.id || inv.invoice_number || inv.invoiceNumber || '').trim();
    const parsed = parseInvoiceNumberSequence(rawId);
    if (parsed) {
      usedGlobal.add(parsed.seqIndex);
      if (parsed.seqIndex > maxSeq) {
        maxSeq = parsed.seqIndex;
      }
    }
  }

  let nextSeq = maxSeq + 1;
  while (usedGlobal.has(nextSeq) && nextSeq <= MAX_INVOICE_SEQUENCE) {
    nextSeq++;
  }

  if (nextSeq > MAX_INVOICE_SEQUENCE) {
    return {
      nextInvoiceNumber: `${prefix}ZZZ099`,
      limitReached: true,
    };
  }

  return {
    nextInvoiceNumber: `${prefix}${encodeInvoiceSuffix(nextSeq)}`,
    limitReached: false,
  };
}

