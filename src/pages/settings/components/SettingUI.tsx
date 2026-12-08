import type { ComponentType, ReactNode } from 'react';

interface SettingItemProps {
  icon: ComponentType<{ size?: number; className?: string }>;
  label: string;
  description: string;
  control: ReactNode;
}

export function SettingItem({ icon: Icon, label, description, control }: SettingItemProps) {
  return (
    <div className="erp-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6">
      <div className="flex items-start gap-4 min-w-0">
        <div className="w-10 h-10 rounded-[10px] bg-surface-hover border border-border-subtle flex items-center justify-center text-muted shrink-0">
          <Icon size={18} />
        </div>
        <div className="flex flex-col gap-1 min-w-0">
          <span className="text-[15px] font-semibold text-foreground leading-snug">
            {label}
          </span>
          <p className="text-[13px] text-muted leading-relaxed m-0 max-w-md">{description}</p>
        </div>
      </div>
      <div className="self-start sm:self-center shrink-0">{control}</div>
    </div>
  );
}

interface SettingSectionProps {
  title: string;
  children: ReactNode;
}

export function SettingSection({ title, children }: SettingSectionProps) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[13px] font-medium text-muted m-0 px-0.5">{title}</h3>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}
