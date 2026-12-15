export interface InvoiceItem {
  description: string;
  sac?: string;
  quantity: number;
  rate: number;
  inventory_item_id?: number;
  asset_id?: string;
  available_stock?: number;
}

export interface InvoiceForm {
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  placeOfSupply: string;
  status?: 'Paid' | 'Pending' | 'Overdue';

  companyName: string;
  companyContact: string;
  companyAddress: string;
  companyCity: string;
  companyState: string;
  companyCountry: string;
  companyPincode: string;
  companyGSTIN: string;

  billToName: string;
  billToPhone?: string;
  billToAddress: string;
  billToCity: string;
  billToState: string;
  billToCountry: string;
  billToPincode: string;
  billToGSTIN: string;

  items: InvoiceItem[];
  gstRate: number;
  cgstRate?: number;
  sgstRate?: number;
  notes: string;
  showAuthorizedSignatory?: boolean;
  authorizedSignatoryName?: string;
}

export interface Invoice {
  id: string;
  client: string;
  amount: number;
  status: 'Paid' | 'Pending' | 'Overdue';
  date: string;
  createdAt?: string;
  backendId?: string | number;
  data?: InvoiceForm & {
    invoiceUrl?: string;
  };
}
