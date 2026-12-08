import { CalendarPlus, MapPin, Users } from 'lucide-react';
import { Button, Card, Space, Tag } from 'antd';

import { getResourceTypeMeta } from './resourceTypeMeta';
import type { Resource } from '../types/index.types';

interface ResourceCardProps {
  resource: Resource;
  onBook: () => void;
}

const ResourceCard = ({ resource, onBook }: ResourceCardProps) => {
  const meta = getResourceTypeMeta(resource.type);
  const Icon = meta.icon;

  return (
    <Card
      hoverable
      size="small"
      className="border-border-subtle rounded-2xl shadow-soft h-full"
      styles={{ body: { display: 'flex', flexDirection: 'column', height: '100%', padding: 20 } }}>
      <div className="flex items-start justify-between gap-2">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${meta.badgeClass}`}>
          <Icon className="h-5 w-5" />
        </div>

        <Tag color={meta.tagColor} icon={<Icon className="h-3 w-3 inline mr-1" />}>
          {resource.type || 'Other'}
        </Tag>
      </div>

      <div className="mt-4 flex-1">
        <h3 className="font-bold text-base text-foreground m-0">{resource.name}</h3>

        <Space orientation="vertical" size={4} className="mt-2.5 w-full">
          {resource.location && (
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>{resource.location}</span>
            </div>
          )}

          {resource.capacity !== undefined && resource.capacity !== null && (
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <Users className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>Capacity: {resource.capacity}</span>
            </div>
          )}
        </Space>

        {resource.description && (
          <p className="mt-3 line-clamp-2 text-xs text-muted mb-0">{resource.description}</p>
        )}
      </div>

      <Button
        type="primary"
        block
        icon={<CalendarPlus size={15} />}
        onClick={onBook}
        className="mt-5">
        Book Resource
      </Button>
    </Card>
  );
};

export default ResourceCard;
