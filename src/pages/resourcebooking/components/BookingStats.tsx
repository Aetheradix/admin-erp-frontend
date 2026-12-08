import { CalendarCheck, Clock3, CircleAlert, CheckCircle2 } from 'lucide-react';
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
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'Confirmed',
      value: confirmed,
      icon: CheckCircle2,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Pending',
      value: pending,
      icon: Clock3,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      label: 'Cancelled',
      value: cancelled,
      icon: CircleAlert,
      color: 'text-rose-600',
      bg: 'bg-rose-50',
    },
  ];

  return (
    <Row gutter={[16, 16]}>
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Col key={stat.label} xs={24} sm={12} lg={6}>
            <Card size="small" style={{ borderRadius: 14 }} styles={{ body: { padding: 20 } }}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500 m-0">{stat.label}</p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 m-0">{stat.value}</p>
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.bg}`}>
                  <Icon className={`h-5 w-5 ${stat.color}`} />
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
