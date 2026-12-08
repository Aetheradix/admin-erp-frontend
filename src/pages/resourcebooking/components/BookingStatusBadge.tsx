import { BadgeCheck, Ban, CheckCircle2, Clock3, XCircle } from 'lucide-react';
import { Tag } from 'antd';

export const BookingStatusBadge = ({ status }: { status?: string }) => {
  const s = status?.toLowerCase();
  switch (s) {
    case 'confirmed':
      return (
        <Tag color="success" icon={<CheckCircle2 size={12} className="inline mr-1" />}>
          Confirmed
        </Tag>
      );
    case 'pending':
      return (
        <Tag color="warning" icon={<Clock3 size={12} className="inline mr-1" />}>
          Pending
        </Tag>
      );
    case 'cancelled':
      return (
        <Tag color="error" icon={<Ban size={12} className="inline mr-1" />}>
          Cancelled
        </Tag>
      );
    case 'rejected':
      return (
        <Tag color="magenta" icon={<XCircle size={12} className="inline mr-1" />}>
          Rejected
        </Tag>
      );
    case 'completed':
      return (
        <Tag color="processing" icon={<BadgeCheck size={12} className="inline mr-1" />}>
          Completed
        </Tag>
      );
    default:
      return <Tag>{status || 'Unknown'}</Tag>;
  }
};
