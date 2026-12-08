interface OrgCanvasControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
}

export function OrgCanvasControls({ onZoomIn, onZoomOut, onFit }: OrgCanvasControlsProps) {
  return (
    <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 z-20 flex flex-col gap-2">
      <div className="flex items-center rounded-full bg-[var(--bg-card)] border border-border-subtle p-1 shadow-md backdrop-blur-md">
        <button
          type="button"
          onClick={onZoomOut}
          className="w-8 h-8 rounded-full hover:bg-surface-subtle text-foreground flex items-center justify-center font-bold text-sm transition-colors cursor-pointer"
          title="Zoom out">
          −
        </button>
        <button
          type="button"
          onClick={onZoomIn}
          className="w-8 h-8 rounded-full hover:bg-surface-subtle text-foreground flex items-center justify-center font-bold text-sm transition-colors cursor-pointer"
          title="Zoom in">
          +
        </button>
        <div className="w-px h-4 bg-border-subtle mx-1" />
        <button
          type="button"
          onClick={onFit}
          className="px-3 h-8 rounded-full hover:bg-surface-subtle text-foreground text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer"
          title="Fit to screen">
          Fit
        </button>
      </div>

      <span className="text-[11px] text-muted-foreground font-medium pl-1 select-none">
        Drag to pan · scroll to zoom · click node for details
      </span>
    </div>
  );
}
