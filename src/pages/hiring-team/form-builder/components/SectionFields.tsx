import { Plus } from 'lucide-react';
import type { FormSectionConfig } from '@/services/employeeProfileService';
import { FieldCard } from './FieldCard';

interface SectionFieldsProps {
  section: FormSectionConfig;
  onOpenAddField: () => void;
  onToggleFieldRequired: (fieldId: string) => void;
  onToggleFieldHidden: (fieldId: string) => void;
  onRemoveField: (fieldId: string) => void;
}

export function SectionFields({
  section,
  onOpenAddField,
  onToggleFieldRequired,
  onToggleFieldHidden,
  onRemoveField,
}: SectionFieldsProps) {
  return (
    <div className="space-y-4 border-t border-border-subtle bg-surface-subtle/30 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold text-foreground uppercase tracking-wider">
          Fields in this section ({section.fields.length})
        </span>
        <button
          type="button"
          onClick={onOpenAddField}
          className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary/20">
          <Plus size={13} />
          Add Field
        </button>
      </div>

      {section.fields.length === 0 ? (
        <div className="p-4 rounded-2xl bg-white border border-border-subtle text-center text-xs text-muted">
          No custom fields configured for this section yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {section.fields.map((field) => (
            <FieldCard
              key={field.key}
              field={field}
              onToggleRequired={() => onToggleFieldRequired(field.id)}
              onToggleHidden={() => onToggleFieldHidden(field.id)}
              onRemove={() => onRemoveField(field.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
