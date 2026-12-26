import React from 'react';
import { Sun, Moon, Palette, Check } from 'lucide-react';
import { Tooltip } from 'antd';
import { InputSwitch } from '@/shared/components/ui/primitives/Switch';
import { getAccentContrastColor } from '@/theme/antdTheme';
import { SettingItem, SettingSection } from '../SettingUI';

interface ThemeColor {
  name: string;
  color: string;
}

interface AppearanceSettingsSectionProps {
  darkMode: boolean;
  accentColor: string;
  themeColors: ThemeColor[];
  onDarkModeChange: (enabled: boolean) => void;
  onAccentColorChange: (color: string) => void;
}

export const AppearanceSettingsSection: React.FC<AppearanceSettingsSectionProps> = ({
  darkMode,
  accentColor,
  themeColors,
  onDarkModeChange,
  onAccentColorChange,
}) => {
  return (
    <SettingSection title="Appearance">
      <SettingItem
        icon={darkMode ? Moon : Sun}
        label="Dark Mode"
        description="Use the Calm Dark palette across every surface and dialog."
        control={<InputSwitch checked={darkMode} onChange={(e) => onDarkModeChange(e.value)} />}
      />
      <SettingItem
        icon={Palette}
        label="Theme Accent Color"
        description="Select a single accent color applied globally to active states, toggles, and primary actions."
        control={
          <div className="flex items-center gap-2.5 flex-wrap">
            {themeColors.map(({ color, name }) => {
              const isSelected = accentColor.toLowerCase() === color.toLowerCase();
              const checkInk = getAccentContrastColor(color);
              return (
                <Tooltip key={color} title={name} mouseEnterDelay={0.3}>
                  <button
                    type="button"
                    onClick={() => onAccentColorChange(color)}
                    className={`erp-accent-dot ${isSelected ? 'is-selected' : ''}`}
                    style={{ backgroundColor: color, color: checkInk }}
                    aria-label={`Select accent color ${name}`}
                    aria-pressed={isSelected}>
                    {isSelected && <Check size={13} strokeWidth={2.5} />}
                  </button>
                </Tooltip>
              );
            })}
          </div>
        }
      />
    </SettingSection>
  );
};
