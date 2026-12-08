import { Eye, Trash2 } from 'lucide-react';
import type { FormFieldConfig } from '@/services/employeeProfileService';

interface FieldCardProps {
  field: FormFieldConfig;
  onToggleRequired: () => void;
  onToggleHidden: () => void;
  onRemove: () => void;
}

export function FieldCard({ field, onToggleRequired, onToggleHidden, onRemove }: FieldCardProps) {
  return (
    <div
      className={`flex min-w-0 flex-col items-start justify-between gap-3 rounded-2xl border p-3.5 sm:flex-row sm:items-center ${
        field.hidden
          ? 'bg-surface-subtle border-dashed border-border-subtle opacity-60'
          : 'bg-white border-border-subtle'
      }`}>
      <div className="min-w-0 w-full">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="break-words text-xs font-bold text-foreground">{field.label}</span>
          {field.required && <span className="text-error font-bold text-xs">*</span>}
          <span className="text-[10px] font-mono text-muted bg-surface-subtle px-1.5 py-0.5 rounded">
            {field.type}
          </span>
        </div>
        <span className="break-all text-[11px] font-mono text-muted">key: {field.key}</span>
      </div>

      <div className="flex w-full items-center justify-end gap-1.5 sm:w-auto">
        <button
          type="button"
          onClick={onToggleRequired}
          className={`min-h-10 rounded-lg px-3 py-1 text-[10px] font-bold ${
            field.required
              ? 'bg-error/10 text-error'
              : 'bg-surface-subtle text-muted hover:text-foreground'
          }`}
          title="Toggle Required">
          {field.required ? 'Req' : 'Opt'}
        </button>

        <button
          type="button"
          onClick={onToggleHidden}
          aria-label={field.hidden ? 'Show field' : 'Hide field'}
          className={`min-h-10 min-w-10 rounded-lg p-1.5 text-xs ${
            field.hidden ? 'bg-warning/10 text-warning' : 'text-muted hover:text-foreground'
          }`}
          title={field.hidden ? 'Show Field' : 'Hide Field'}>
          <Eye size={13} />
        </button>

        <button
          type="button"
          onClick={onRemove}
          aria-label={`Delete ${field.label}`}
          className="min-h-10 min-w-10 rounded-lg p-1.5 text-muted transition-colors hover:text-error"
          title="Delete Field">
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}
