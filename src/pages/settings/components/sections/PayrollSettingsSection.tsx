import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Calculator,
  ShieldCheck,
  Check,
  Building,
  Save,
  Loader2,
  Clock,
  Sparkles,
  Info,
} from 'lucide-react';
import { SettingSection } from '../SettingUI';
import {
  getStoredPayrollSettings,
  saveStoredPayrollSettings,
  AVAILABLE_PAY_PERIODS,
  type PayrollSettings,
  type PayPeriodType,
} from '@/types/payrollSettings';
import {
  useGetPayrollSettingsQuery,
  useUpdatePayrollSettingsMutation,
} from '@/store/api/settingslice';
import { showToast } from '@/components/ui/composed/Toast.utils';

export const PayrollSettingsSection: React.FC = () => {
  const [settings, setSettings] = useState<PayrollSettings>(getStoredPayrollSettings);
  const [customDays, setCustomDays] = useState<number>(10);
  const [financialYear, setFinancialYear] = useState<string>('2026-2027');
  const [cessPercent, setCessPercent] = useState<number>(4);

  const { data: backendData, isLoading: isFetching, refetch } = useGetPayrollSettingsQuery();
  const [updatePayrollSettings, { isLoading: isSaving }] = useUpdatePayrollSettingsMutation();

  // Populate from backend if available
  useEffect(() => {
    if (backendData) {
      const bData = backendData.data || backendData;
      setSettings((prev) => {
        const nextEnabled = { ...prev.enabledPayPeriods };
        if (Array.isArray(bData.enabledPayPeriods)) {
          nextEnabled.weekly = bData.enabledPayPeriods.includes('weekly');
          nextEnabled.biweekly = bData.enabledPayPeriods.includes('biweekly');
          nextEnabled.semiMonthly = bData.enabledPayPeriods.includes('semi-monthly');
          nextEnabled.monthly = bData.enabledPayPeriods.includes('monthly');
          nextEnabled.custom = bData.enabledPayPeriods.includes('custom');
        } else if (bData.payPeriodConfigs) {
          if (bData.payPeriodConfigs.weekly?.enabled !== undefined)
            nextEnabled.weekly = Boolean(bData.payPeriodConfigs.weekly.enabled);
          if (bData.payPeriodConfigs.biweekly?.enabled !== undefined)
            nextEnabled.biweekly = Boolean(bData.payPeriodConfigs.biweekly.enabled);
          if (bData.payPeriodConfigs['semi-monthly']?.enabled !== undefined)
            nextEnabled.semiMonthly = Boolean(bData.payPeriodConfigs['semi-monthly'].enabled);
          if (bData.payPeriodConfigs.monthly?.enabled !== undefined)
            nextEnabled.monthly = Boolean(bData.payPeriodConfigs.monthly.enabled);
          if (bData.payPeriodConfigs.custom?.enabled !== undefined)
            nextEnabled.custom = Boolean(bData.payPeriodConfigs.custom.enabled);
        }

        const tax = bData.taxSettings || {};
        if (tax.financialYear) setFinancialYear(tax.financialYear);
        if (tax.cessPercent !== undefined) setCessPercent(Number(tax.cessPercent));
        if (bData.payPeriodConfigs?.custom?.customDays) {
          setCustomDays(Number(bData.payPeriodConfigs.custom.customDays));
        }

        return {
          ...prev,
          enabledPayPeriods: nextEnabled,
          defaultPayPeriod: (bData.defaultPayPeriod as PayPeriodType) || prev.defaultPayPeriod,
          defaultTaxRegime:
            tax.defaultRegime === 'old' || tax.defaultRegime === 'Old Regime'
              ? 'Old Regime'
              : 'New Regime',
          standardDeductionNew: Number(tax.standardDeductionNew) || prev.standardDeductionNew,
          standardDeductionOld: Number(tax.standardDeductionOld) || prev.standardDeductionOld,
          rebateLimitNewRegime: Number(tax.rebateThresholdNew) || prev.rebateLimitNewRegime,
          rebateLimitOldRegime: Number(tax.rebateThresholdOld) || prev.rebateLimitOldRegime,
        };
      });
    }
  }, [backendData]);

  // Synchronize with external updates
  useEffect(() => {
    const handleUpdate = () => {
      setSettings(getStoredPayrollSettings());
    };
    window.addEventListener('payroll_settings_updated', handleUpdate);
    return () => window.removeEventListener('payroll_settings_updated', handleUpdate);
  }, []);

  const updateSetting = <K extends keyof PayrollSettings>(key: K, value: PayrollSettings[K]) => {
    const next = { ...settings, [key]: value };
    setSettings(next);
  };

  const togglePeriod = (periodId: keyof PayrollSettings['enabledPayPeriods']) => {
    const currentEnabled = settings.enabledPayPeriods[periodId];
    // Don't allow disabling all
    const activeCount = Object.values(settings.enabledPayPeriods).filter(Boolean).length;
    if (currentEnabled && activeCount <= 1) {
      showToast({
        severity: 'warn',
        summary: 'Cannot Disable',
        detail: 'At least one pay period schedule must remain enabled for the company.',
      });
      return;
    }

    const nextEnabled = {
      ...settings.enabledPayPeriods,
      [periodId]: !currentEnabled,
    };

    // If disabled period was the default, pick another enabled one
    let newDefault = settings.defaultPayPeriod;
    if (!nextEnabled[periodId] && settings.defaultPayPeriod === periodId) {
      const firstActive = Object.keys(nextEnabled).find(
        (k) => nextEnabled[k as keyof typeof nextEnabled]
      ) as PayPeriodType;
      newDefault = firstActive || 'monthly';
    }

    setSettings({
      ...settings,
      enabledPayPeriods: nextEnabled,
      defaultPayPeriod: newDefault,
    });
  };

  const handleSaveAll = async () => {
    const enabledList: string[] = [];
    if (settings.enabledPayPeriods.weekly) enabledList.push('weekly');
    if (settings.enabledPayPeriods.biweekly) enabledList.push('biweekly');
    if (settings.enabledPayPeriods.semiMonthly) enabledList.push('semi-monthly');
    if (settings.enabledPayPeriods.monthly) enabledList.push('monthly');
    if (settings.enabledPayPeriods.custom) enabledList.push('custom');

    const payload = {
      enabledPayPeriods: enabledList,
      defaultPayPeriod: settings.defaultPayPeriod,
      payPeriodConfigs: {
        weekly: {
          cyclesPerYear: 52,
          standardWorkingDays: 5,
          cutoffDay: 'Friday',
          enabled: settings.enabledPayPeriods.weekly,
        },
        biweekly: {
          cyclesPerYear: 26,
          standardWorkingDays: 10,
          enabled: settings.enabledPayPeriods.biweekly,
        },
        'semi-monthly': {
          cyclesPerYear: 24,
          standardWorkingDays: 15,
          enabled: settings.enabledPayPeriods.semiMonthly,
        },
        monthly: {
          cyclesPerYear: 12,
          standardWorkingDays: 30,
          enabled: settings.enabledPayPeriods.monthly,
        },
        custom: {
          customDays: Number(customDays) || 10,
          standardWorkingDays: 8,
          enabled: settings.enabledPayPeriods.custom,
        },
      },
      taxSettings: {
        defaultRegime: settings.defaultTaxRegime === 'Old Regime' ? 'old' : 'new',
        financialYear,
        standardDeductionNew: settings.standardDeductionNew || 75000,
        standardDeductionOld: settings.standardDeductionOld || 50000,
        rebateThresholdNew: settings.rebateLimitNewRegime || 1200000,
        rebateThresholdOld: settings.rebateLimitOldRegime || 500000,
        cessPercent,
      },
    };

    try {
      await updatePayrollSettings(payload).unwrap();
      saveStoredPayrollSettings(settings);
      showToast({
        severity: 'success',
        summary: 'Payroll Settings Saved',
        detail: 'Company payroll master toggles & tax rules updated successfully on backend.',
      });
      refetch();
    } catch (err: any) {
      console.warn('Backend save failed, saved locally:', err);
      saveStoredPayrollSettings(settings);
      showToast({
        severity: 'success',
        summary: 'Saved Locally',
        detail: 'Settings saved in local cache. Backend sync will retry on next connection.',
      });
    }
  };

  return (
    <SettingSection title="Payroll & Pay Periods Master">
      {/* Pay Periods Configuration Card */}
      <div className="erp-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-5">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-[10px] bg-surface-hover border border-border-subtle flex items-center justify-center text-muted shrink-0">
              <Calendar size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-semibold text-foreground">
                  Company Allowed Pay Periods
                </span>
                {isFetching && (
                  <span className="inline-flex items-center gap-1 text-xs text-muted font-medium">
                    <Loader2 size={12} className="animate-spin text-primary" /> Syncing...
                  </span>
                )}
              </div>
              <p className="text-[13px] text-muted leading-relaxed mt-1 mb-0">
                Configure which payroll frequencies are permitted. Employees are assigned to one of
                these cycles on hire.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={isSaving}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-[10px] bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0">
            {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {isSaving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>

        {/* Interactive Selection Cards for Allowed Periods */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
          {AVAILABLE_PAY_PERIODS.map((period) => {
            const key =
              period.id === 'semi-monthly'
                ? 'semiMonthly'
                : (period.id as keyof PayrollSettings['enabledPayPeriods']);
            const isEnabled = settings.enabledPayPeriods[key];
            const isDefault = settings.defaultPayPeriod === period.id;

            return (
              <div
                key={period.id}
                role="button"
                tabIndex={0}
                onClick={() => togglePeriod(key)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    togglePeriod(key);
                  }
                }}
                className={`cursor-pointer rounded-[12px] p-4 border transition-colors duration-150 select-none ${
                  isEnabled
                    ? 'border-primary/40 bg-primary-soft'
                    : 'border-border-subtle bg-background hover:bg-surface-hover hover:border-border-strong opacity-75'
                }`}>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold text-foreground">
                      {period.label}
                    </span>
                    {period.isCommonInUS && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-[8px] bg-surface-hover text-muted border border-border-subtle">
                        US Common
                      </span>
                    )}
                  </div>
                  <div
                    className={`w-5 h-5 rounded-[6px] flex items-center justify-center transition-colors duration-150 ${
                      isEnabled
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-border-strong bg-surface-elevated'
                    }`}>
                    {isEnabled && <Check size={13} strokeWidth={3} />}
                  </div>
                </div>

                <p className="text-[12px] text-muted leading-snug line-clamp-2 m-0">
                  {period.description}
                </p>

                <div className="mt-3 pt-2.5 border-t border-border-subtle flex items-center justify-between text-xs">
                  <span className="text-muted">
                    {typeof period.periodsPerYear === 'number'
                      ? `${period.periodsPerYear} cycles/yr`
                      : period.periodsPerYear}
                  </span>
                  {isEnabled && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateSetting('defaultPayPeriod', period.id);
                      }}
                      className={`px-2.5 py-0.5 rounded-[8px] text-[11px] font-medium transition-colors duration-150 cursor-pointer ${
                        isDefault
                          ? 'bg-primary text-primary-foreground font-semibold'
                          : 'text-muted hover:text-foreground hover:bg-surface-hover'
                      }`}>
                      {isDefault ? 'Default' : 'Set Default'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Default Frequency Selector & Custom Cycle Length */}
        <div className="mt-5 pt-4 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[13px] font-medium text-foreground mb-1.5">
              Default Pay Frequency (For New Hires)
            </label>
            <select
              value={settings.defaultPayPeriod}
              onChange={(e) => updateSetting('defaultPayPeriod', e.target.value as PayPeriodType)}
              className="w-full h-9 px-3 rounded-[10px] bg-surface-elevated border border-border-subtle hover:border-border-strong text-[13px] text-foreground focus:outline-none focus:border-primary focus:ring-[3px] focus:ring-primary-soft transition-colors duration-150">
              {AVAILABLE_PAY_PERIODS.filter((p) => {
                const k =
                  p.id === 'semi-monthly'
                    ? 'semiMonthly'
                    : (p.id as keyof PayrollSettings['enabledPayPeriods']);
                return settings.enabledPayPeriods[k];
              }).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} ({p.frequencyName})
                </option>
              ))}
            </select>
            <p className="text-xs text-muted mt-1.5 mb-0">
              Pre-selected automatically on employee creation and salary slip generation.
            </p>
          </div>

          {settings.enabledPayPeriods.custom && (
            <div>
              <label className="block text-[13px] font-medium text-foreground mb-1.5">
                Custom Cycle Length (Days)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={customDays}
                  onChange={(e) => setCustomDays(Number(e.target.value))}
                  className="w-full h-9 px-3 rounded-[10px] bg-surface-elevated border border-border-subtle hover:border-border-strong text-[13px] text-foreground focus:outline-none focus:border-primary focus:ring-[3px] focus:ring-primary-soft font-mono transition-colors duration-150"
                  placeholder="e.g. 10"
                />
                <span className="text-xs font-medium text-muted whitespace-nowrap">
                  days/cycle
                </span>
              </div>
              <p className="text-xs text-muted mt-1.5 mb-0">
                Standard duration in days when running custom off-cycle payrolls.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Tax Slabs & Compensation Master Card */}
      <div className="erp-card p-5 sm:p-6">
        <div className="flex items-start gap-4 mb-5">
          <div className="w-10 h-10 rounded-[10px] bg-surface-hover border border-border-subtle flex items-center justify-center text-muted shrink-0">
            <Calculator size={18} />
          </div>
          <div>
            <span className="text-[15px] font-semibold text-foreground">
              Statutory Tax Rules & Regime Defaults
            </span>
            <p className="text-[13px] text-muted leading-relaxed mt-1 mb-0">
              Statutory deductions, section 87A rebate thresholds, and current financial year rules
              enforced by the backend calculation engine.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Default Regime Selection */}
          <div className="p-4 rounded-[12px] bg-background border border-border-subtle">
            <label className="block text-[13px] font-medium text-foreground mb-2.5">
              Default Company Tax Regime
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => updateSetting('defaultTaxRegime', 'New Regime')}
                className={`py-2 px-3 rounded-[10px] text-xs font-medium transition-colors duration-150 border cursor-pointer ${
                  settings.defaultTaxRegime === 'New Regime'
                    ? 'bg-primary-soft text-primary border-primary font-semibold'
                    : 'bg-surface-elevated text-muted border-border-subtle hover:bg-surface-hover hover:text-foreground'
                }`}>
                New Regime (&lt; 12L)
              </button>
              <button
                type="button"
                onClick={() => updateSetting('defaultTaxRegime', 'Old Regime')}
                className={`py-2 px-3 rounded-[10px] text-xs font-medium transition-colors duration-150 border cursor-pointer ${
                  settings.defaultTaxRegime === 'Old Regime'
                    ? 'bg-primary-soft text-primary border-primary font-semibold'
                    : 'bg-surface-elevated text-muted border-border-subtle hover:bg-surface-hover hover:text-foreground'
                }`}>
                Old Regime (80C / HRA)
              </button>
            </div>
            <p className="text-xs text-muted mt-2.5 mb-0">
              Employees can individually choose or switch their preferred regime upon hire.
            </p>
          </div>

          {/* Standard Deductions Card */}
          <div className="p-4 rounded-[12px] bg-background border border-border-subtle flex flex-col justify-between">
            <div>
              <span className="block text-[13px] font-medium text-foreground mb-1">
                Standard Deduction Limit
              </span>
              <p className="text-xs text-muted mb-3">
                Statutory annual deduction automatically subtracted before tax calculation.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-surface-elevated p-2.5 rounded-[10px] border border-border-subtle">
                <span className="text-[11px] text-muted block">New Regime</span>
                <span className="text-sm font-semibold text-foreground font-mono">
                  ₹{settings.standardDeductionNew.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="bg-surface-elevated p-2.5 rounded-[10px] border border-border-subtle">
                <span className="text-[11px] text-muted block">Old Regime</span>
                <span className="text-sm font-semibold text-foreground font-mono">
                  ₹{settings.standardDeductionOld.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 87A Rebate Thresholds Panel */}
        <div className="mt-4 p-4 rounded-[12px] bg-background border border-border-subtle">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[13px] font-medium text-foreground flex items-center gap-1.5">
              <Sparkles size={14} className="text-primary" /> Section 87A Rebate Thresholds
            </span>
            <span className="text-xs font-medium text-primary font-mono">FY {financialYear}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-surface-elevated p-2.5 rounded-[10px] border border-border-subtle">
              <span className="text-[11px] text-muted block">New Regime (Zero Tax)</span>
              <span className="text-sm font-semibold text-foreground font-mono">
                Up to ₹{settings.rebateLimitNewRegime.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="bg-surface-elevated p-2.5 rounded-[10px] border border-border-subtle">
              <span className="text-[11px] text-muted block">Old Regime (Rebate limit)</span>
              <span className="text-sm font-semibold text-foreground font-mono">
                Up to ₹{settings.rebateLimitOldRegime.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="bg-surface-elevated p-2.5 rounded-[10px] border border-border-subtle">
              <span className="text-[11px] text-muted block">Health &amp; Education Cess</span>
              <span className="text-sm font-semibold text-foreground font-mono">
                {cessPercent}% on total tax
              </span>
            </div>
          </div>
        </div>

        {/* Statutory Exemptions Checklist */}
        <div className="mt-4 pt-4 border-t border-border-subtle flex flex-wrap items-center gap-4 text-xs text-muted">
          <div className="flex items-center gap-1.5">
            <ShieldCheck size={15} className="text-primary" />
            <span>Employer PF exempt up to 12% of basic</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ShieldCheck size={15} className="text-muted" />
            <span>Section 80CCD(2) Employer NPS exempt</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Building size={15} className="text-muted" />
            <span>Fiscal Year: April - March ({financialYear})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock size={15} className="text-muted" />
            <span>Standard Working Days: 30 / Month</span>
          </div>
        </div>

        {/* Save Bar */}
        <div className="mt-5 pt-4 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-muted flex items-center gap-1.5 m-0">
            <Info size={14} className="text-primary shrink-0" /> Changes take effect immediately
            across all newly created payroll cycles and salary slips.
          </p>
          <button
            type="button"
            onClick={handleSaveAll}
            disabled={isSaving}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-[10px] bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0">
            {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {isSaving ? 'Saving Master Settings...' : 'Save Master Settings'}
          </button>
        </div>
      </div>
    </SettingSection>
  );
};
