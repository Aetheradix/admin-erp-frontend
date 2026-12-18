import type { InvoiceForm } from './types';
import { validateInvoiceNumberFormat } from './invoiceNumber';

export type InvoiceFormErrors = Record<string, string>;

export function validateInvoiceForm(form: InvoiceForm): InvoiceFormErrors {
  const errors: InvoiceFormErrors = {};
  const items = Array.isArray(form.items) ? form.items : [];

  const numberError = validateInvoiceNumberFormat(form.invoiceNumber);
  if (numberError) {
    errors.invoiceNumber = numberError;
  }
  if (!form.billToName?.trim()) {
    errors.billToName = 'Vendor or customer name is required.';
  }
  if (!form.billToPhone?.trim()) {
    errors.billToPhone = 'Vendor phone number is required.';
  }

  const gst = Number(form.gstRate ?? 0);
  if (!Number.isFinite(gst) || gst < 0 || gst > 100) {
    errors.gstRate = 'GST rate must be between 0% and 100%.';
  }

  if (items.length === 0) {
    errors.items = 'Please add at least one line item.';
  } else {
    const hasInvalidItem = items.some((item) => {
      const qty = Number(item.quantity ?? 0);
      const rate = Number(item.rate ?? 0);
      return (
        !item.description?.trim() ||
        !Number.isFinite(qty) ||
        qty <= 0 ||
        !Number.isFinite(rate) ||
        rate < 0
      );
    });
    if (hasInvalidItem) {
      errors.items =
        'Please ensure all items have a description, quantity greater than zero, and a non-negative rate.';
    }
  }

  return errors;
}
