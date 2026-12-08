import { Activity } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { DashboardActivityItem } from '../../types';
import { WorkDeliveryEmpty, WorkDeliveryList } from './WorkDeliveryPrimitives';

export function ActivityTab({ items }: { items: DashboardActivityItem[] }) {
  return (
    <div className="flex-1 flex flex-col pt-1">
      {items.length === 0 ? (
        <WorkDeliveryEmpty
          icon={Activity}
          title="No recent activity logs"
          message="Your daily punch, leave, and system events will show here."
        />
      ) : (
        <WorkDeliveryList>
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="p-3 rounded-[10px] bg-background hover:bg-surface-hover border border-border-subtle transition-colors duration-150 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      'w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0',
                      item.color
                    )}>
                    <Icon size={15} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-medium text-foreground truncate m-0">
                      {item.title}
                    </h4>
                    <p className="text-xs text-muted mt-0.5 mb-0">{item.time}</p>
                  </div>
                </div>
                <span className="text-xs font-medium px-2 py-0.5 rounded-[6px] bg-surface-elevated border border-border-subtle text-muted shrink-0">
                  {item.type}
                </span>
              </div>
            );
          })}
        </WorkDeliveryList>
      )}
    </div>
  );
}
