import { Sliders } from 'lucide-react';

interface FormBuilderBannerProps {
  activeSections: number;
}

export function FormBuilderBanner({ activeSections }: FormBuilderBannerProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex min-w-0 items-start gap-3 sm:items-center">
        <Sliders size={20} className="text-primary shrink-0" />
        <div className="text-xs text-foreground">
          <strong>Dynamic Form Engine:</strong> Changes made here take effect immediately for all
          pending and new employee onboarding sessions without needing backend code deployments.
        </div>
      </div>
      <span className="self-start rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-mono font-bold text-primary sm:self-auto">
        {activeSections} Active Sections
      </span>
    </div>
  );
}
