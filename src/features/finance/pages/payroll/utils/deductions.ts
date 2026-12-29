export const isProfessionalTaxName = (name: string): boolean => {
  const n = (name || '').toLowerCase().trim();
  return (
    n.includes('professional tax') ||
    n.includes('prof tax') ||
    n.includes('prof. tax') ||
    n === 'pt' ||
    n.startsWith('pt ') ||
    n.endsWith(' pt') ||
    n.includes('(pt)')
  );
};

export const isIncomeTaxTdsName = (name: string): boolean => {
  const n = (name || '').toLowerCase().trim();
  if (isProfessionalTaxName(n)) return false;
  return (
    n.includes('tds') ||
    n.includes('income tax') ||
    n.includes('tax deducted') ||
    n === 'tax' ||
    n === 'income_tax_tds' ||
    n === 'incometax'
  );
};

export const isProvidentFundName = (name: string): boolean => {
  const n = (name || '').toLowerCase().trim();
  return n.includes('pf') || n.includes('provident');
};
