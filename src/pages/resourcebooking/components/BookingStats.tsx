import { CalendarCheck, CheckCircle2, CircleAlert, Clock3 } from 'lucide-react';
import { Card, Col, Row } from 'antd';

interface BookingStatsProps {
  bookings: Array<{ status?: string }>;
}

const BookingStats = ({ bookings }: BookingStatsProps) => {
  const total = bookings.length;
  const confirmed = bookings.filter(
    (booking) => booking.status?.toLowerCase() === 'confirmed'
  ).length;
  const pending = bookings.filter((booking) => booking.status?.toLowerCase() === 'pending').length;
  const cancelled = bookings.filter(
    (booking) => booking.status?.toLowerCase() === 'cancelled'
  ).length;

  const stats = [
    {
      label: 'My Bookings',
      value: total,
      icon: CalendarCheck,
      iconClass: 'text-primary',
      bgClass: 'bg-primary/10 border border-primary/20',
    },
    {
      label: 'Confirmed',
      value: confirmed,
      icon: CheckCircle2,
      iconClass: 'text-emerald-600',
      bgClass: 'bg-emerald-500/10 border border-emerald-500/20',
    },
    {
      label: 'Pending',
      value: pending,
      icon: Clock3,
      iconClass: 'text-amber-600',
      bgClass: 'bg-amber-500/10 border border-amber-500/20',
    },
    {
      label: 'Cancelled',
      value: cancelled,
      icon: CircleAlert,
      iconClass: 'text-rose-600',
      bgClass: 'bg-rose-500/10 border border-rose-500/20',
    },
  ];

  return (
    <Row gutter={[16, 16]}>
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Col key={stat.label} xs={24} sm={12} lg={6}>
            <Card
              size="small"
              className="border-border-subtle rounded-2xl shadow-soft"
              styles={{ body: { padding: 20 } }}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted m-0">
                    {stat.label}
                  </p>
                  <p className="mt-1.5 text-3xl font-black text-foreground tracking-tight m-0">
                    {stat.value}
                  </p>
                </div>
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl shrink-0 ${stat.bgClass}`}>
                  <Icon className={`h-5 w-5 ${stat.iconClass}`} />
                </div>
              </div>
            </Card>
          </Col>
        );
      })}
    </Row>
  );
};

export default BookingStats;
