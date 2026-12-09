import { CalendarPlus, CheckCircle2, MapPin, Users } from 'lucide-react';
import { Button, Tag } from 'antd';

import { cleanResourceLabel, getResourceTypeMeta } from './resourceTypeMeta';
import type { Resource } from '../types/index.types';

interface ResourceCardProps {
  resource: Resource;
  onBook: () => void;
}

const ResourceCard = ({ resource, onBook }: ResourceCardProps) => {
  const meta = getResourceTypeMeta(resource.type, resource.name);
  const Icon = meta.icon;
  const displayName = cleanResourceLabel(resource.name) || 'Resource';
  const displayLocation = cleanResourceLabel(resource.location);
  const displayDescription = cleanResourceLabel(resource.description);

  return (
    <div className="group flex flex-col justify-between h-full p-5 rounded-3xl bg-surface-elevated border border-border-subtle shadow-soft hover:border-primary/40 hover:shadow-md transition-all">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-2xl shrink-0 transition-transform group-hover:scale-105 ${meta.badgeClass}`}>
            <Icon className="h-5 w-5" />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            <Tag color={meta.tagColor} icon={<Icon className="h-3 w-3 inline mr-1" />}>
              {meta.label}
            </Tag>
            {resource.status === 'Active' && (
              <Tag color="success" icon={<CheckCircle2 className="h-3 w-3 inline mr-1" />}>
                Available
              </Tag>
            )}
          </div>
        </div>

        <h3 className="mt-4 font-bold text-base text-foreground m-0 truncate" title={displayName}>
          {displayName}
        </h3>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {displayLocation && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-surface-subtle border border-border-subtle text-xs text-muted">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="truncate max-w-[180px]">{displayLocation}</span>
            </span>
          )}

          {resource.capacity !== undefined && resource.capacity !== null && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-surface-subtle border border-border-subtle text-xs text-muted">
              <Users className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>Capacity: {resource.capacity}</span>
            </span>
          )}
        </div>

        {displayDescription && (
          <p className="mt-3 line-clamp-2 text-xs text-muted leading-relaxed mb-0">
            {displayDescription}
          </p>
        )}
      </div>

      <Button
        type="primary"
        block
        icon={<CalendarPlus size={15} />}
        onClick={onBook}
        className="mt-5 font-semibold">
        Book Resource
      </Button>
    </div>
  );
};

export default ResourceCard;
