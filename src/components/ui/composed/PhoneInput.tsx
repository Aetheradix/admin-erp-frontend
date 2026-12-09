import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import {
  COUNTRY_CODES,
  DEFAULT_COUNTRY_CODE,
  formatCompositePhone,
  parsePhoneNumber,
  type CountryCodeItem,
} from '@/utils/countryCodes';

function CountryFlag({ code, flag, name }: { code: string; flag: string; name: string }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <span className="text-sm leading-none shrink-0" aria-hidden="true">
        {flag}
      </span>
    );
  }

  return (
    <img
      src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`}
      alt={name}
      className="w-5 h-3.5 object-cover rounded-xs border border-slate-200/80 shrink-0"
      onError={() => setImgFailed(true)}
    />
  );
}

export interface PhoneInputProps {
  /** Composite phone string (e.g. "+91 9876543210") */
  value?: string;
  /** Fires with composite string (e.g. "+91 9876543210", or "" when local digits are cleared) */
  onChange?: (value: string) => void;
  /** Optional explicit country code (for split-field callers) */
  countryCode?: string;
  /** Optional explicit local phone number (for split-field callers) */
  phoneNumber?: string;
  /** Fires with (countryCode, localNumber) when either changes */
  onPhonePartsChange?: (countryCode: string, phoneNumber: string) => void;
  defaultCountryCode?: string;
  label?: string;
  required?: boolean;
  error?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
  placeholder?: string;
  className?: string;
}

export const PhoneInput: React.FC<PhoneInputProps> = ({
  value,
  onChange,
  countryCode,
  phoneNumber,
  onPhonePartsChange,
  defaultCountryCode = DEFAULT_COUNTRY_CODE,
  label,
  required = false,
  error,
  disabled = false,
  id,
  name,
  placeholder,
  className = '',
}) => {
  const initialParsed = parsePhoneNumber(
    value,
    countryCode,
    phoneNumber,
    defaultCountryCode
  );

  const [preferredDialCode, setPreferredDialCode] = useState<string>(
    initialParsed.countryCode || defaultCountryCode
  );
  const [preferredIsoCode, setPreferredIsoCode] = useState<string>(() => {
    const match = COUNTRY_CODES.find(
      (c) => c.dialCode === (initialParsed.countryCode || defaultCountryCode)
    );
    return match?.code || 'IN';
  });

  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const telInputRef = useRef<HTMLInputElement>(null);

  const isSplitMode = phoneNumber !== undefined || countryCode !== undefined;

  // Derive active dial code + local phone number cleanly from props + preferred selector state
  const { activeDialCode, activeLocalNumber } = useMemo(() => {
    if (isSplitMode) {
      return {
        activeDialCode: countryCode || preferredDialCode || defaultCountryCode,
        activeLocalNumber: phoneNumber ?? '',
      };
    }

    const raw = (value ?? '').trim();
    if (!raw) {
      return {
        activeDialCode: preferredDialCode || defaultCountryCode,
        activeLocalNumber: '',
      };
    }

    if (raw.startsWith('+')) {
      const parsed = parsePhoneNumber(raw, undefined, undefined, preferredDialCode);
      return {
        activeDialCode: parsed.countryCode,
        activeLocalNumber: parsed.phoneNumber,
      };
    }

    return {
      activeDialCode: preferredDialCode || defaultCountryCode,
      activeLocalNumber: value ?? '',
    };
  }, [isSplitMode, countryCode, phoneNumber, value, preferredDialCode, defaultCountryCode]);

  const currentCountry: CountryCodeItem = useMemo(() => {
    const isoMatch = COUNTRY_CODES.find(
      (c) => c.code === preferredIsoCode && c.dialCode === activeDialCode
    );
    return (
      isoMatch ||
      COUNTRY_CODES.find((c) => c.dialCode === activeDialCode) ||
      COUNTRY_CODES.find((c) => c.dialCode === defaultCountryCode) ||
      COUNTRY_CODES[0]
    );
  }, [preferredIsoCode, activeDialCode, defaultCountryCode]);

  const filteredCountries = useMemo(() => {
    if (!search.trim()) return COUNTRY_CODES;
    const q = search.toLowerCase().trim();
    return COUNTRY_CODES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [search]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 40);
    return () => clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearch('');
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setSearch('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const emitChange = (nextDialCode: string, nextLocalNumber: string) => {
    onPhonePartsChange?.(nextDialCode, nextLocalNumber);
    onChange?.(formatCompositePhone(nextDialCode, nextLocalNumber));
  };

  const handleSelectCountry = (country: CountryCodeItem) => {
    setPreferredDialCode(country.dialCode);
    setPreferredIsoCode(country.code);
    setIsOpen(false);
    setSearch('');
    emitChange(country.dialCode, activeLocalNumber);
    telInputRef.current?.focus();
  };

  const handleLocalNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw.trim().startsWith('+')) {
      const parsed = parsePhoneNumber(raw, undefined, undefined, activeDialCode);
      const matched = COUNTRY_CODES.find((c) => c.dialCode === parsed.countryCode);
      setPreferredDialCode(parsed.countryCode);
      if (matched) setPreferredIsoCode(matched.code);
      emitChange(parsed.countryCode, parsed.phoneNumber);
      return;
    }

    emitChange(activeDialCode, raw);
  };

  return (
    <div className="flex flex-col gap-1 w-full" ref={containerRef}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-0.5">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      <div
        className={`relative flex items-center w-full h-11 rounded-xl border bg-white shadow-xs transition-all duration-200 ${
          error
            ? 'border-red-400 ring-2 ring-red-100'
            : isOpen
              ? 'border-primary ring-2 ring-primary/10'
              : 'border-border-subtle hover:border-slate-300 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10'
        } ${disabled ? 'opacity-60 cursor-not-allowed bg-slate-50' : ''} ${className}`}>
        {/* Country Code Dropdown Trigger */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            if (isOpen) {
              setIsOpen(false);
              setSearch('');
            } else {
              setIsOpen(true);
            }
          }}
          aria-label="Select country code"
          aria-expanded={isOpen}
          className="h-full px-2.5 flex items-center gap-1.5 bg-slate-50/80 hover:bg-slate-100 text-slate-800 transition-colors border-r border-border-subtle shrink-0 cursor-pointer select-none rounded-l-[inherit] outline-none"
          title={`Selected: ${currentCountry.name} (${currentCountry.dialCode})`}>
          <CountryFlag
            code={currentCountry.code}
            flag={currentCountry.flag}
            name={currentCountry.name}
          />
          <span className="text-xs font-bold text-slate-800 font-mono tracking-tight">
            {currentCountry.dialCode}
          </span>
          <ChevronDown
            size={12}
            className={`text-slate-400 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-primary' : ''
            }`}
          />
        </button>

        {/* Local Phone Input */}
        <input
          ref={telInputRef}
          id={id}
          name={name}
          type="tel"
          disabled={disabled}
          value={activeLocalNumber}
          onChange={handleLocalNumberChange}
          placeholder={placeholder || currentCountry.placeholder || 'Phone number'}
          className="flex-1 h-full px-3 text-sm bg-transparent border-0 text-slate-900 placeholder:text-slate-400 focus:outline-none font-medium min-w-0"
        />

        {/* Searchable Country List Popover */}
        {isOpen && (
          <div className="absolute top-[calc(100%+4px)] left-0 z-[1000] w-72 max-w-[calc(100vw-32px)] bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-2 border-b border-slate-100 bg-slate-50/80 sticky top-0 z-10 flex items-center gap-2">
              <Search size={14} className="text-slate-400 shrink-0 ml-1" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country or code..."
                className="w-full text-xs py-1 px-1.5 bg-transparent border-0 outline-none text-slate-800 placeholder:text-slate-400 font-medium"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="text-xs text-slate-400 hover:text-slate-700 px-1 cursor-pointer">
                  ✕
                </button>
              )}
            </div>

            <div className="max-h-60 overflow-y-auto divide-y divide-slate-50 py-1">
              {filteredCountries.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 font-medium">
                  No matching country found
                </div>
              ) : (
                filteredCountries.map((c) => {
                  const isSelected = c.code === currentCountry.code;
                  return (
                    <button
                      type="button"
                      key={`${c.code}-${c.dialCode}`}
                      onClick={() => handleSelectCountry(c)}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-orange-50/70 text-[#e8583a] font-bold'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}>
                      <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
                        <CountryFlag code={c.code} flag={c.flag} name={c.name} />
                        <span className="truncate">{c.name}</span>
                        {isSelected && (
                          <Check size={13} className="text-[#e8583a] shrink-0 ml-auto" />
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0 pl-1">
                        {c.dialCode}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {error && <p className="mt-0.5 text-xs font-medium text-red-500">{error}</p>}
    </div>
  );
};

