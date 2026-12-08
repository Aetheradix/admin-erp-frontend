import { CheckCircle2, Home, Calendar as CalendarIcon, Clock } from 'lucide-react';
import { useGetAttendanceStatsQuery } from '@/store/api/attendanceSlice';

export function AttendanceStats() {
  const { data: statsData, isLoading } = useGetAttendanceStatsQuery();

  const stats = [
    {
      label: 'Days Present',
      value: String(statsData?.daysPresent ?? '0'),
      icon: CheckCircle2,
      color: 'text-success',
      bg: 'bg-success/10',
    },
    {
      label: 'Work from Home',
      value: String(statsData?.wfhCount ?? '0'),
      icon: Home,
      color: 'text-info',
      bg: 'bg-info/10',
    },
    {
      label: 'On Leave',
      value: String(statsData?.leaveCount ?? '0'),
      icon: CalendarIcon,
      color: 'text-warning',
      bg: 'bg-warning/10',
    },
    {
      label: 'Avg Check-in',
      value: String(statsData?.avgCheckIn ?? '--:--'),
      icon: Clock,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 animate-pulse sm:gap-4 lg:grid-cols-4 lg:gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-24 rounded-3xl border border-border-subtle bg-white shadow-soft sm:h-32 sm:rounded-[2rem]"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="flex flex-col gap-3 rounded-3xl border border-border-subtle bg-white p-4 shadow-soft sm:gap-4 sm:rounded-[2rem] sm:p-6">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-2xl sm:h-12 sm:w-12 sm:rounded-3xl ${stat.bg} ${stat.color}`}>
            <stat.icon size={20} className="sm:h-6 sm:w-6" />
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-black text-foreground sm:text-2xl">{stat.value}</span>
            <span className="text-[10px] font-bold uppercase tracking-wide text-muted sm:text-xs sm:tracking-wider">
              {stat.label}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
