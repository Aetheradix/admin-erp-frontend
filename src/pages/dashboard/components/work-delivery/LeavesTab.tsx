import { useNavigate } from 'react-router-dom';
import { Calendar, Home } from 'lucide-react';
import type { MyUpcomingLeaveItem } from '@/types/dashboard';
import { cn } from '@/utils/cn';
import { WorkDeliveryEmpty, WorkDeliveryList, WorkDeliveryRow } from './WorkDeliveryPrimitives';

const STATUS_CLASSES: Record<string, string> = {
  Approved: 'bg-primary-soft text-primary',
  Rejected: 'bg-error/15 text-error',
};

export function LeavesTab({ leaves }: { leaves: MyUpcomingLeaveItem[] }) {
  const navigate = useNavigate();

  return (
    <div className="flex-1 flex flex-col pt-1">
      {leaves.length === 0 ? (
        <WorkDeliveryEmpty
          icon={Calendar}
          title="No pending or upcoming leave applications"
          action={
            <button
              type="button"
              onClick={() => navigate('/calendar')}
              className="mt-2.5 text-[13px] font-medium text-primary hover:underline cursor-pointer">
              Apply for Leave
            </button>
          }
        />
      ) : (
        <WorkDeliveryList padded={false}>
          {leaves.map((leave) => (
            <WorkDeliveryRow key={leave.id} onClick={() => navigate('/calendar')}>
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-[8px] bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  {leave.type === 'Work from home' ? <Home size={15} /> : <Calendar size={15} />}
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-foreground truncate m-0">
                    {leave.type}
                  </h4>
                  <p className="text-[13px] text-muted truncate mt-0.5 mb-0">
                    {leave.startDate}{' '}
                    {leave.endDate && leave.endDate !== leave.startDate
                      ? `to ${leave.endDate}`
                      : ''}
                    {leave.reason ? ` · "${leave.reason}"` : ''}
                  </p>
                </div>
              </div>

              <span
                className={cn(
                  'text-xs font-medium px-2.5 py-0.5 rounded-[6px] shrink-0',
                  STATUS_CLASSES[leave.status] ?? 'bg-warning/15 text-warning'
                )}>
                {leave.status}
              </span>
            </WorkDeliveryRow>
          ))}
        </WorkDeliveryList>
      )}
    </div>
  );
}
