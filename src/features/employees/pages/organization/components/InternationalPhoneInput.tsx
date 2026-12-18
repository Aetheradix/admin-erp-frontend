import React from 'react';
import { PhoneInput } from '@/shared/components/ui/composed/PhoneInput';

interface InternationalPhoneInputProps {
  countryCode: string;
  phoneNumber: string;
  onChange: (countryCode: string, phoneNumber: string) => void;
  error?: string;
  disabled?: boolean;
}

export const InternationalPhoneInput: React.FC<InternationalPhoneInputProps> = ({
  countryCode,
  phoneNumber,
  onChange,
  error,
  disabled = false,
}) => {
  return (
    <PhoneInput
      countryCode={countryCode}
      phoneNumber={phoneNumber}
      onPhonePartsChange={onChange}
      error={error}
      disabled={disabled}
      className="h-11.5 rounded-md"
    />
  );
};
