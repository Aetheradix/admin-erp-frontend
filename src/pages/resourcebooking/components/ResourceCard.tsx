import { Building2, CalendarPlus, Car, MapPin, Monitor, Package, Users } from 'lucide-react';
import { Button, Card, Space, Tag } from 'antd';

import type { Resource } from '../types/index.types';

interface ResourceCardProps {
  resource: Resource;
  onBook: () => void;
}

function getResourceMeta(type?: string) {
  switch ((type || '').toLowerCase()) {
    case 'room':
      return { icon: Building2, color: 'blue', bg: 'bg-blue-50 text-blue-600' };
    case 'vehicle':
      return { icon: Car, color: 'green', bg: 'bg-emerald-50 text-emerald-600' };
    case 'equipment':
      return { icon: Monitor, color: 'purple', bg: 'bg-indigo-50 text-indigo-600' };
    default:
      return { icon: Package, color: 'default', bg: 'bg-slate-100 text-slate-600' };
  }
}

const ResourceCard = ({ resource, onBook }: ResourceCardProps) => {
  const meta = getResourceMeta(resource.type);
  const Icon = meta.icon;

  return (
    <Card
      hoverable
      size="small"
      style={{ borderRadius: 14, height: '100%' }}
      styles={{ body: { display: 'flex', flexDirection: 'column', height: '100%', padding: 20 } }}>
      <div className="flex items-start justify-between gap-2">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${meta.bg}`}>
          <Icon className="h-5 w-5" />
        </div>

        <Tag color={meta.color} icon={<Icon className="h-3 w-3 inline mr-1" />}>
          {resource.type}
        </Tag>
      </div>

      <div className="mt-4 flex-1">
        <h3 className="font-semibold text-base text-slate-900 m-0">{resource.name}</h3>

        <Space orientation="vertical" size={4} className="mt-2 w-full">
          {resource.location && (
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>{resource.location}</span>
            </div>
          )}

          {resource.capacity !== undefined && resource.capacity !== null && (
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>Capacity: {resource.capacity}</span>
            </div>
          )}
        </Space>

        {resource.description && (
          <p className="mt-3 line-clamp-2 text-xs text-slate-500 mb-0">{resource.description}</p>
        )}
      </div>

      <Button
        type="primary"
        block
        icon={<CalendarPlus size={15} />}
        onClick={onBook}
        className="mt-5">
        Book Now
      </Button>
    </Card>
  );
};

export default ResourceCard;
