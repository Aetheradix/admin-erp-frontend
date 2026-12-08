import { Eye, RotateCcw, Save } from 'lucide-react';
import { PageHeader } from '@/components/ui/composed/PageHeader';

interface FormBuilderHeaderProps {
  isSaving: boolean;
  onReset: () => void;
  onPreview: () => void;
  onSave: () => void;
}

export function FormBuilderHeader({
  isSaving,
  onReset,
  onPreview,
  onSave,
}: FormBuilderHeaderProps) {
  return (
    <PageHeader
      title="Dynamic Form Builder"
      subtitle="Customize sections, fields, validations, and role assignments for employee onboarding."
      back
      actions={
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-end sm:gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-white px-4 py-2 text-xs font-bold text-muted transition-colors hover:bg-surface-subtle hover:text-foreground sm:w-auto">
            <RotateCcw size={13} />
            Reset Defaults
          </button>

          <button
            type="button"
            onClick={onPreview}
            className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-white px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-surface-subtle sm:w-auto">
            <Eye size={14} className="text-primary" />
            Preview Form
          </button>

          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-bold text-primary-foreground shadow-xs transition-colors hover:bg-primary-hover disabled:opacity-50 sm:w-auto">
            <Save size={14} />
            Publish Configuration
          </button>
        </div>
      }
    />
  );
}
