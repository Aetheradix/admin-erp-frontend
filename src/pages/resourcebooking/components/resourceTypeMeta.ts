import { Building2, Car, Monitor, Package } from 'lucide-react';

export function cleanResourceLabel(value?: string | null): string {
  if (!value) return '';
  return value
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function getResourceTypeMeta(type?: string, fallbackName?: string) {
  const normalized = cleanResourceLabel(type).toLowerCase();
  const hinted = normalized || cleanResourceLabel(fallbackName).toLowerCase();

  if (normalized.includes('room') || (!normalized && hinted.includes('room'))) {
    return {
      icon: Building2,
      tagColor: 'blue',
      badgeClass: 'bg-blue-500/10 text-blue-600 border border-blue-500/20',
      label: 'Room',
    };
  }
  if (normalized.includes('vehicle') || (!normalized && (hinted.includes('car') || hinted.includes('vehicle')))) {
    return {
      icon: Car,
      tagColor: 'green',
      badgeClass: 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20',
      label: 'Vehicle',
    };
  }
  if (normalized.includes('equipment') || (!normalized && (hinted.includes('laptop') || hinted.includes('projector') || hinted.includes('macbook')))) {
    return {
      icon: Monitor,
      tagColor: 'purple',
      badgeClass: 'bg-violet-500/10 text-violet-600 border border-violet-500/20',
      label: 'Equipment',
    };
  }
  return {
    icon: Package,
    tagColor: 'default',
    badgeClass: 'bg-primary/10 text-primary border border-primary/20',
    label: cleanResourceLabel(type) || 'Other',
  };
}
