import React from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/primitives/Button';
import { SettingSection } from '../SettingUI';

interface DangerZoneSectionProps {
  onCacheReset: () => void;
}

export const DangerZoneSection: React.FC<DangerZoneSectionProps> = ({ onCacheReset }) => {
  return (
    <SettingSection title="Danger Zone">
      <div className="erp-card p-5 sm:p-6 border-error/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          <div className="w-10 h-10 rounded-[10px] bg-error/10 border border-error/25 flex items-center justify-center text-error shrink-0">
            <Trash2 size={18} />
          </div>
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-[15px] font-semibold text-foreground">
              System Cache Reset
            </span>
            <p className="text-[13px] text-muted leading-relaxed m-0 max-w-md">
              Clears locally stored preferences, refreshes metadata, and signs out of this session.
            </p>
          </div>
        </div>
        <Button
          variant="danger"
          size="small"
          onClick={onCacheReset}
          className="shrink-0">
          Reset Cache & Logout
        </Button>
      </div>
    </SettingSection>
  );
};
