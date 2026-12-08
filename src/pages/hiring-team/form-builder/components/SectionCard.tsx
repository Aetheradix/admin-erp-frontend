import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Eye, Layers } from 'lucide-react';
import type { FormSectionConfig } from '@/services/employeeProfileService';
import { SECTION_ICONS, TEAM_OPTIONS } from '../constants';
import type { SectionHandlers } from '../types';
import { SectionFields } from './SectionFields';

interface SectionCardProps {
  section: FormSectionConfig;
  index: number;
  totalSections: number;
  expanded: boolean;
  handlers: SectionHandlers;
}

export function SectionCard({
  section,
  index,
  totalSections,
  expanded,
  handlers,
}: SectionCardProps) {
  const Icon = SECTION_ICONS[section.id] || Layers;

  return (
    <div
      className={`rounded-3xl border transition-all ${
        section.hidden
          ? 'bg-surface-subtle/50 border-dashed border-border-subtle opacity-70'
          : 'bg-white border-border-subtle shadow-xs'
      }`}>
      {/* Section Header Accordion */}
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={handlers.onToggleExpanded}
          className="flex min-w-0 flex-1 cursor-pointer select-none items-start gap-3 text-left sm:items-center">
          <div className="w-10 h-10 rounded-2xl bg-surface-subtle border border-border-subtle flex items-center justify-center text-primary">
            <Icon size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-black text-foreground">{section.title}</h4>
              {section.required && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-error bg-error/10 px-2 py-0.5 rounded-md">
                  Required
                </span>
              )}
              {section.hidden && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted bg-surface-subtle px-2 py-0.5 rounded-md">
                  Hidden
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs leading-5 text-muted">{section.description}</p>
          </div>
        </button>

        {/* Section Quick Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {/* Responsible Team Dropdown */}
          <select
            value={section.assignedToTeam || 'Employee'}
            onChange={(e) => handlers.onChangeTeam(e.target.value)}
            className="min-h-10 min-w-0 flex-1 rounded-xl border border-border-subtle bg-surface-subtle px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 sm:flex-initial"
            title="Assigned handling team">
            {TEAM_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {/* Toggle Required */}
          <button
            type="button"
            onClick={handlers.onToggleRequired}
            className={`min-h-10 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
              section.required
                ? 'bg-error/10 text-error border border-error/20'
                : 'bg-surface-subtle text-muted hover:text-foreground'
            }`}>
            {section.required ? 'Mandatory' : 'Optional'}
          </button>

          {/* Toggle Hidden */}
          <button
            type="button"
            onClick={handlers.onToggleHidden}
            aria-label={section.hidden ? 'Show section' : 'Hide section'}
            className={`min-h-10 min-w-10 rounded-xl p-2 transition-colors ${
              section.hidden
                ? 'bg-warning/10 text-warning'
                : 'bg-surface-subtle text-muted hover:text-foreground'
            }`}
            title={section.hidden ? 'Show Section' : 'Hide Section'}>
            <Eye size={15} />
          </button>

          {/* Move Up/Down */}
          <div className="flex items-center gap-1 border-l border-border-subtle pl-2">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => handlers.onMove('up')}
              aria-label="Move section up"
              className="min-h-10 min-w-10 rounded-lg p-1.5 text-muted hover:bg-surface-subtle hover:text-foreground disabled:opacity-30"
              title="Move Up">
              <ArrowUp size={14} />
            </button>
            <button
              type="button"
              disabled={index === totalSections - 1}
              onClick={() => handlers.onMove('down')}
              aria-label="Move section down"
              className="min-h-10 min-w-10 rounded-lg p-1.5 text-muted hover:bg-surface-subtle hover:text-foreground disabled:opacity-30"
              title="Move Down">
              <ArrowDown size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={handlers.onToggleExpanded}
            aria-label={expanded ? 'Collapse section' : 'Expand section'}
            className="min-h-10 min-w-10 rounded-lg p-2 text-muted hover:bg-surface-subtle hover:text-foreground">
            {expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          </button>
        </div>
      </div>

      {/* Expanded Fields List */}
      {expanded && (
        <SectionFields
          section={section}
          onOpenAddField={handlers.onOpenAddField}
          onToggleFieldRequired={handlers.onToggleFieldRequired}
          onToggleFieldHidden={handlers.onToggleFieldHidden}
          onRemoveField={handlers.onRemoveField}
        />
      )}
    </div>
  );
}
