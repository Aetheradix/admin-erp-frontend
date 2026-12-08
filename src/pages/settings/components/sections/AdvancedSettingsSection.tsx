import React, { useState } from 'react';
import { Sparkles, Database, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/primitives/Button';
import { Input } from '@/components/ui/primitives/Input';
import { InputSwitch } from '@/components/ui/primitives/Switch';
import { SettingItem, SettingSection } from '../SettingUI';

interface AdvancedSettingsSectionProps {
  geminiApiKey: string;
  autoArchive: boolean;
  onGeminiApiKeySave: (key: string) => void;
  onAutoArchiveChange: (enabled: boolean) => void;
  onOpenTokenModal: () => void;
}

export const AdvancedSettingsSection: React.FC<AdvancedSettingsSectionProps> = ({
  geminiApiKey,
  autoArchive,
  onGeminiApiKeySave,
  onAutoArchiveChange,
  onOpenTokenModal,
}) => {
  const [draftKey, setDraftKey] = useState<string | null>(null);
  const keyInput = draftKey !== null ? draftKey : geminiApiKey || '';

  return (
    <SettingSection title="Advanced & Data">
      <SettingItem
        icon={Sparkles}
        label="Gemini AI Copilot Key"
        description="Set your Google Gemini API Key to enable the Aether Copilot agent."
        control={
          <div className="flex items-center gap-2">
            <Input
              type="password"
              placeholder="AIzaSy..."
              value={keyInput}
              onChange={(e) => setDraftKey(e.target.value)}
              className="!w-44 sm:!w-52 font-mono text-xs"
            />
            <Button
              variant="primary"
              size="small"
              onClick={() => {
                onGeminiApiKeySave(keyInput);
                setDraftKey(null);
              }}>
              Save
            </Button>
          </div>
        }
      />
      <SettingItem
        icon={Database}
        label="Auto-Archive Records"
        description="Periodically move closed projects to the historical database."
        control={
          <InputSwitch checked={autoArchive} onChange={(e) => onAutoArchiveChange(e.value)} />
        }
      />
      <SettingItem
        icon={Share2}
        label="Integration API Access"
        description="Manage tokens for external system connections and bots."
        control={
          <Button variant="secondary" size="small" onClick={onOpenTokenModal}>
            Manage Tokens
          </Button>
        }
      />
    </SettingSection>
  );
};
