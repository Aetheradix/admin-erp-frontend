import { HEATMAP_LEGEND } from '../../constants';

export function HeatmapLegend() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-3 border-t border-border-subtle text-xs text-muted">
      <span className="font-medium">Daily Activity</span>
      <div className="flex flex-wrap items-center gap-3 font-medium">
        {HEATMAP_LEGEND.map((item) => (
          <span key={item.label} className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-[3px] ${item.className}`} /> {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
