import type { ReactElement } from 'react';
import { Tooltip } from 'antd';

interface NavTooltipProps {
  label: string;
  /** Tooltips are only useful while the sidebar is collapsed. */
  enabled: boolean;
  children: ReactElement;
}

/**
 * Right-side tooltip used for collapsed sidebar navigation items.
 * Rendered through antd's portal, so it is never clipped by the sidebar.
 */
export function NavTooltip({ label, enabled, children }: NavTooltipProps) {
  if (!enabled) return children;

  return (
    <Tooltip
      title={label}
      placement="right"
      mouseEnterDelay={0.15}
      mouseLeaveDelay={0}
      classNames={{ root: 'erp-nav-tooltip' }}>
      {children}
    </Tooltip>
  );
}
