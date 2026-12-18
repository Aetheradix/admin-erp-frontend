import React from 'react';
import { Cloud, HardDrive } from 'lucide-react';
import { useGetStorageStatusQuery } from '@/features/operations/api/settingsSlice';
import {
  getPreferredStorageMode,
  setPreferredStorageMode,
  type StorageModeTier,
} from '@/utils/storageMode';
import { cn } from '@/utils/cn';

interface StorageDestinationSelectorProps {
  value?: StorageModeTier;
  onChange?: (mode: StorageModeTier) => void;
  className?: string;
  compact?: boolean;
}

export const StorageDestinationSelector: React.FC<StorageDestinationSelectorProps> = ({
  value,
  onChange,
  className,
  compact = false,
}) => {
  const { data: status } = useGetStorageStatusQuery();
  const [localMode, setLocalMode] = React.useState<StorageModeTier>(
    () => value || getPreferredStorageMode() || status?.mode || 'paid'
  );

  const activeMode: StorageModeTier = value || localMode;

  React.useEffect(() => {
    if (!value && !getPreferredStorageMode() && status?.mode) {
      setLocalMode(status.mode);
    }
  }, [status?.mode, value]);

  const handleSelect = (mode: StorageModeTier) => {
    setLocalMode(mode);
    setPreferredStorageMode(mode);
    onChange?.(mode);
  };

  const allowChoice = status?.allowUserModeChoice !== false;
  const gdriveReady = Boolean(status?.isGoogleDriveConfigured);
  const paidLabel =
    status?.paidProvider === 's3'
      ? 'Bucket (S3/R2)'
      : status?.paidProvider === 'cloudinary'
        ? 'Bucket (Cloudinary)'
        : status?.paidProvider === 'sftp'
          ? 'Bucket (SFTP)'
          : 'Bucket Storage';

  if (!allowChoice && status) {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-border-subtle bg-surface-subtle text-muted',
          className
        )}>
        {status.mode === 'free' ? <Cloud size={12} /> : <HardDrive size={12} />}
        <span>Storage: {status.mode === 'free' ? 'Google Drive (Free)' : paidLabel}</span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-subtle/80 p-1',
        className
      )}
      role="group"
      aria-label="Upload storage destination">
      <button
        type="button"
        onClick={() => handleSelect('paid')}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md font-semibold transition-all cursor-pointer',
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs',
          activeMode === 'paid'
            ? 'bg-primary text-white shadow-xs'
            : 'text-muted hover:text-foreground'
        )}>
        <HardDrive size={12} />
        <span>Paid · {paidLabel}</span>
      </button>

      <button
        type="button"
        onClick={() => handleSelect('free')}
        disabled={status ? !gdriveReady : false}
        title={
          status && !gdriveReady
            ? 'Configure Google Drive under Settings > Cloud Storage first'
            : 'Upload to free Google Drive storage'
        }
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md font-semibold transition-all',
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs',
          status && !gdriveReady ? 'opacity-45 cursor-not-allowed text-muted' : 'cursor-pointer',
          activeMode === 'free'
            ? 'bg-emerald-600 text-white shadow-xs'
            : 'text-muted hover:text-foreground'
        )}>
        <Cloud size={12} />
        <span>Free · Google Drive</span>
      </button>
    </div>
  );
};

