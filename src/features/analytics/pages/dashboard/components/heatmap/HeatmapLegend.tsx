import { HEATMAP_LEGEND } from '../../constants';

export function HeatmapLegend() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-3 mt-3 border-t border-border-subtle/50 text-[11px] text-muted">
      <span className="font-semibold">Attendance status</span>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 font-medium">
        {HEATMAP_LEGEND.map((item) => (
          <span key={item.label} className="flex items-center gap-1">
            <span className={`w-3 h-3 rounded-[3px] ${item.className}`} /> {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
