import { useState } from 'react';
import { fetchSensitiveVaultDetails } from '@/services/employeeProfileService';
import { getFormDraft } from '@/utils/formDraftManager';
import type { SensitiveFieldKey } from '../types';

interface SensitiveProfileUser {
  id?: number | string;
}

interface VaultDetails {
  bank?: Record<string, string | undefined>;
  identity?: Record<string, string | undefined>;
}

export function useSensitiveProfileFields(user: SensitiveProfileUser) {
  const [visibleFields, setVisibleFields] = useState<Record<SensitiveFieldKey, boolean>>({
    accountNumber: false,
    panNumber: false,
    aadhaarNumber: false,
    passportNumber: false,
  });
  const [vaultUnmasked, setVaultUnmasked] = useState<VaultDetails | null>(null);
  const [isLoadingField, setIsLoadingField] = useState<Record<string, boolean>>({});

  const toggleSensitiveField = async (fieldKey: SensitiveFieldKey) => {
    const willShow = !visibleFields[fieldKey];
    if (willShow && !vaultUnmasked) {
      setIsLoadingField((prev) => ({ ...prev, [fieldKey]: true }));
      try {
        const data = await fetchSensitiveVaultDetails(user.id, true);
        if (data) setVaultUnmasked(data);
      } catch (err) {
        console.warn('Failed to fetch decrypted vault data:', err);
      } finally {
        setIsLoadingField((prev) => ({ ...prev, [fieldKey]: false }));
      }
    }
    setVisibleFields((prev) => ({ ...prev, [fieldKey]: willShow }));
  };

  const getSensitiveDisplay = (
    fieldKey: SensitiveFieldKey,
    storedValue?: string,
    vaultValue?: string
  ): string => {
    if (visibleFields[fieldKey]) {
      if (vaultValue && !vaultValue.includes('•')) return vaultValue;
      if (user?.id) {
        if (fieldKey === 'accountNumber') {
          const draft = getFormDraft<{ accountNumber?: string }>(user.id, 'bank')?.data
            ?.accountNumber;
          if (draft && !draft.includes('•')) return draft;
        } else {
          const draft = getFormDraft<Record<string, string | undefined>>(user.id, 'identity')?.data;
          const value = draft?.[fieldKey];
          if (value && !value.includes('•')) return value;
        }
      }
      if (storedValue && !storedValue.includes('•')) return storedValue;
      return vaultValue || storedValue || 'Not provided';
    }

    const unmaskedCandidate =
      (vaultValue && !vaultValue.includes('•') ? vaultValue : null) ||
      (storedValue && !storedValue.includes('•') ? storedValue : null);
    if (unmaskedCandidate) {
      const clean = unmaskedCandidate.trim();
      switch (fieldKey) {
        case 'accountNumber':
          return `•••• ${clean.slice(-4)}`;
        case 'aadhaarNumber': {
          const compact = clean.replace(/[\s-]/g, '');
          return `•••••••• ${compact.slice(-4)}`;
        }
        case 'panNumber':
          return clean.length === 10
            ? `${clean.slice(0, 3)}•••••${clean.slice(-2)}`
            : `•••••• ${clean.slice(-4)}`;
        case 'passportNumber':
          return clean.length >= 4
            ? `${clean.charAt(0)}•••••${clean.slice(-2)}`
            : `•••• ${clean.slice(-2) || clean}`;
      }
    }
    if (storedValue) {
      if (fieldKey === 'accountNumber' && storedValue.includes('•')) {
        const last4 = storedValue.replace(/[\s•-]/g, '');
        return `•••• ${last4.slice(-4) || storedValue.slice(-4)}`;
      }
      if (fieldKey === 'aadhaarNumber' && storedValue.includes('•')) {
        const last4 = storedValue.replace(/[\s•-]/g, '');
        return `•••••••• ${last4.slice(-4) || storedValue.slice(-4)}`;
      }
      return storedValue;
    }
    return 'Not provided';
  };

  return {
    visibleFields,
    vaultUnmasked,
    isLoadingField,
    toggleSensitiveField,
    getSensitiveDisplay,
  };
}
