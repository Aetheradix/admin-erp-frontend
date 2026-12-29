import { useMemo } from 'react';
import {
  useGetCompanyProfileQuery,
  type CompanyProfileData,
} from '@/features/employees';
import { resolveImageUrl } from '@/utils/imageUrl';

export const FALLBACK_COMPANY_NAME = 'Aetheradix Private Limited';
export const FALLBACK_COMPANY_SHORT_NAME = 'AETHERADIX';
export const FALLBACK_COMPANY_CONTACT = 'Pratyush Shrivastava';
export const FALLBACK_COMPANY_STREET = 'F-N 507, Crystal Tower, IBD Kings Park';
export const FALLBACK_COMPANY_CITY = 'Bawadia Kalan, Bhopal';
export const FALLBACK_COMPANY_STATE = 'Madhya Pradesh';
export const FALLBACK_COMPANY_COUNTRY = 'India';
export const FALLBACK_COMPANY_PINCODE = '462039';
export const FALLBACK_COMPANY_GSTIN = '23ABDCA8625L1ZJ';
export const FALLBACK_COMPANY_FULL_ADDRESS =
  'F-N 507, Crystal Tower, IBD Kings Park, Bawadia Kalan, Bhopal, MP | 462039';
export const FALLBACK_COMPANY_TAGLINE = 'Enterprise Cloud & ERP Solutions';

export interface ParsedCompanyAddress {
  companyAddress: string;
  companyCity: string;
  companyState: string;
  companyCountry: string;
  companyPincode: string;
}

export interface InvoiceCompanyDefaults extends ParsedCompanyAddress {
  companyName: string;
  companyContact: string;
  companyGSTIN: string;
}

/**
 * Splits a free-form organization address string into invoice issuer address fields,
 * falling back to default address segments only when no address is configured.
 */
export function parseCompanyAddress(rawAddress?: string | null): ParsedCompanyAddress {
  const trimmed = (rawAddress || '').trim();
  if (!trimmed) {
    return {
      companyAddress: FALLBACK_COMPANY_STREET,
      companyCity: FALLBACK_COMPANY_CITY,
      companyState: FALLBACK_COMPANY_STATE,
      companyCountry: FALLBACK_COMPANY_COUNTRY,
      companyPincode: FALLBACK_COMPANY_PINCODE,
    };
  }

  let working = trimmed;
  let companyPincode = '';

  const pinMatch = working.match(/(?:[|,-]\s*|\s+)(\d{5,6})\s*$/);
  if (pinMatch) {
    companyPincode = pinMatch[1];
    working = working.slice(0, pinMatch.index).replace(/[|,-]\s*$/, '').trim();
  }

  const parts = working
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return {
      companyAddress: trimmed,
      companyCity: '',
      companyState: '',
      companyCountry: '',
      companyPincode,
    };
  }

  if (parts.length === 1) {
    return {
      companyAddress: parts[0],
      companyCity: '',
      companyState: '',
      companyCountry: '',
      companyPincode,
    };
  }

  if (parts.length === 2) {
    return {
      companyAddress: parts[0],
      companyCity: parts[1],
      companyState: '',
      companyCountry: '',
      companyPincode,
    };
  }

  const lastPart = parts[parts.length - 1];
  const hasExplicitCountry = /^(india|usa|united states|uk|united kingdom|uae|canada|australia)$/i.test(
    lastPart
  );

  if (hasExplicitCountry && parts.length >= 4) {
    return {
      companyAddress: parts.slice(0, -3).join(', '),
      companyCity: parts[parts.length - 3],
      companyState: parts[parts.length - 2],
      companyCountry: lastPart,
      companyPincode,
    };
  }

  return {
    companyAddress: parts.slice(0, -2).join(', '),
    companyCity: parts[parts.length - 2],
    companyState: lastPart,
    companyCountry: '',
    companyPincode,
  };
}

export function getCompanyFullAddress(
  profile?: CompanyProfileData | null,
  fallback = FALLBACK_COMPANY_FULL_ADDRESS
): string {
  return profile?.address?.trim() || profile?.hq_office?.address?.trim() || fallback;
}

export function getCompanyDisplayName(
  profile?: CompanyProfileData | null,
  fallback = FALLBACK_COMPANY_NAME
): string {
  return profile?.name?.trim() || fallback;
}

export function getCompanyShortName(
  profile?: CompanyProfileData | null,
  fallback = FALLBACK_COMPANY_SHORT_NAME
): string {
  const name = profile?.name?.trim();
  return name || fallback;
}

export function getCompanyContactText(
  profile?: CompanyProfileData | null,
  fallback = FALLBACK_COMPANY_CONTACT
): string {
  const email = profile?.email?.trim();
  const phone = profile?.phone?.trim();
  if (email && phone) return `${email} | ${phone}`;
  return email || phone || fallback;
}

export function buildInvoiceCompanyDefaults(
  profile?: CompanyProfileData | null
): InvoiceCompanyDefaults {
  const rawAddress = profile?.address?.trim() || profile?.hq_office?.address?.trim() || '';
  const parsedAddress = parseCompanyAddress(rawAddress);

  return {
    companyName: getCompanyDisplayName(profile, FALLBACK_COMPANY_NAME),
    companyContact: getCompanyContactText(profile, FALLBACK_COMPANY_CONTACT),
    ...parsedAddress,
    companyCountry: parsedAddress.companyCountry || FALLBACK_COMPANY_COUNTRY,
    companyGSTIN: FALLBACK_COMPANY_GSTIN,
  };
}

export function getCompanyLogoUrl(profile?: CompanyProfileData | null): string {
  return resolveImageUrl(profile?.logo_url);
}

/**
 * Shared hook wrapping RTK Query's `useGetCompanyProfileQuery` with normalized defaults
 * for invoices, payroll, salary slips, and financial reports.
 */
export function useCompanyDefaults() {
  const { data: profileResponse, isLoading, isFetching } = useGetCompanyProfileQuery();
  const profile = profileResponse?.data ?? null;

  return useMemo(() => {
    const companyName = getCompanyDisplayName(profile, FALLBACK_COMPANY_NAME);
    const companyShortName = getCompanyShortName(profile, FALLBACK_COMPANY_SHORT_NAME);
    const companyAddress = getCompanyFullAddress(profile, FALLBACK_COMPANY_FULL_ADDRESS);
    const companyPhone = profile?.phone?.trim() || '';
    const companyEmail = profile?.email?.trim() || '';
    const companyWebsite = profile?.website?.trim() || '';
    const companyTagline = profile?.tagline?.trim() || FALLBACK_COMPANY_TAGLINE;
    const companyLogoUrl = getCompanyLogoUrl(profile);
    const invoiceCompanyDefaults = buildInvoiceCompanyDefaults(profile);

    return {
      profile,
      companyName,
      companyShortName,
      companyAddress,
      companyPhone,
      companyEmail,
      companyWebsite,
      companyTagline,
      companyLogoUrl,
      invoiceCompanyDefaults,
      isLoading,
      isFetching,
    };
  }, [profile, isLoading, isFetching]);
}

