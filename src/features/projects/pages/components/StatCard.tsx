import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: number;
  icon: ReactNode;
  color: string;
  accent: string;
  onClick?: () => void;
  active?: boolean;
}

export function StatCard({ label, value, icon, color, accent, onClick, active }: StatCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`relative flex w-full flex-col gap-2 rounded-xl border p-4 text-left transition-all duration-150 select-none ${
        active
          ? 'border-primary bg-primary/5 shadow-sm'
          : 'border-border-subtle bg-card hover:border-primary/30 hover:shadow-sm'
      }`}
      style={active ? { borderColor: accent, backgroundColor: `${accent}10` } : undefined}>
      <span className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted">{label}</span>
        <span style={{ color }}>{icon}</span>
      </span>
      <span className="text-2xl font-black" style={{ color: active ? color : undefined }}>
        {value}
      </span>
    </button>
  );
}
