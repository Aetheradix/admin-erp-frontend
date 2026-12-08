import React from 'react';
import { Globe, Monitor } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Select } from '@/components/ui/primitives/Select';
import { SettingItem, SettingSection } from '../SettingUI';

interface GeneralSettingsSectionProps {
  language: string;
  density: 'compact' | 'spacious';
  languages: { label: string; value: string }[];
  onLanguageChange: (lang: string) => void;
  onDensityChange: (density: 'compact' | 'spacious') => void;
}

export const GeneralSettingsSection: React.FC<GeneralSettingsSectionProps> = ({
  language,
  density,
  languages,
  onLanguageChange,
  onDensityChange,
}) => {
  const { t } = useTranslation();

  return (
    <SettingSection title={t('settings.generalSection')}>
      <SettingItem
        icon={Globe}
        label={t('settings.systemLanguage')}
        description={t('settings.systemLanguageDesc')}
        control={
          <Select
            options={languages}
            value={language}
            onChange={(e) => {
              const val = typeof e === 'string' ? e : e?.value || e;
              if (val) onLanguageChange(val as string);
            }}
            className="!w-44"
          />
        }
      />
      <SettingItem
        icon={Monitor}
        label={t('settings.displayDensity')}
        description={t('settings.displayDensityDesc')}
        control={
          <div className="inline-flex items-center gap-1 bg-background p-1 rounded-[10px] border border-border-subtle">
            <button
              type="button"
              onClick={() => onDensityChange('compact')}
              className={`h-8 px-3.5 rounded-[8px] text-xs font-medium transition-colors duration-150 cursor-pointer ${
                density === 'compact'
                  ? 'bg-primary-soft text-primary font-semibold'
                  : 'text-muted hover:text-foreground hover:bg-surface-hover'
              }`}>
              {t('common.compact')}
            </button>
            <button
              type="button"
              onClick={() => onDensityChange('spacious')}
              className={`h-8 px-3.5 rounded-[8px] text-xs font-medium transition-colors duration-150 cursor-pointer ${
                density === 'spacious'
                  ? 'bg-primary-soft text-primary font-semibold'
                  : 'text-muted hover:text-foreground hover:bg-surface-hover'
              }`}>
              {t('common.spacious')}
            </button>
          </div>
        }
      />
    </SettingSection>
  );
};
