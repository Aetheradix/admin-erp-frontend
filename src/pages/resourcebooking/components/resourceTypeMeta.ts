import { Building2, Car, Monitor, Package } from 'lucide-react';

export function getResourceTypeMeta(type?: string) {
  switch ((type || '').toLowerCase()) {
    case 'room':
      return {
        icon: Building2,
        tagColor: 'blue',
        badgeClass: 'bg-blue-500/10 text-blue-600 border border-blue-500/20',
      };
    case 'vehicle':
      return {
        icon: Car,
        tagColor: 'green',
        badgeClass: 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20',
      };
    case 'equipment':
      return {
        icon: Monitor,
        tagColor: 'purple',
        badgeClass: 'bg-violet-500/10 text-violet-600 border border-violet-500/20',
      };
    default:
      return {
        icon: Package,
        tagColor: 'default',
        badgeClass: 'bg-primary/10 text-primary border border-primary/20',
      };
  }
}

