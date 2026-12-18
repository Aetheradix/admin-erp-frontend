import { useState } from 'react';
import { Globe } from 'lucide-react';
import { QUICK_LINK_ICON_MAP, deriveFaviconUrlFromUrl } from '@/utils/quickLinks';

interface QuickLinkAvatarProps {
  name: string;
  url?: string | null;
  faviconUrl?: string | null;
  customIcon?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

export function QuickLinkAvatar({
  name,
  url,
  faviconUrl,
  customIcon,
  size = 'md',
}: QuickLinkAvatarProps) {
  const resolvedFavicon = faviconUrl || deriveFaviconUrlFromUrl(url);
  const [failedFaviconUrl, setFailedFaviconUrl] = useState<string | null>(null);
  const imgFailed = Boolean(resolvedFavicon && failedFaviconUrl === resolvedFavicon);

  const dims =
    size === 'sm'
      ? 'w-7 h-7 rounded-lg'
      : size === 'lg'
        ? 'w-11 h-11 rounded-xl'
        : 'w-9 h-9 rounded-xl';
  const imgDims = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';
  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 20 : 17;

  if (customIcon && QUICK_LINK_ICON_MAP[customIcon]) {
    const IconComp = QUICK_LINK_ICON_MAP[customIcon].icon;
    return (
      <div
        className={`${dims} bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0`}>
        <IconComp size={iconSize} />
      </div>
    );
  }

  if (resolvedFavicon && !imgFailed) {
    return (
      <div
        className={`${dims} bg-surface-subtle border border-border-subtle flex items-center justify-center shrink-0 overflow-hidden`}>
        <img
          src={resolvedFavicon}
          alt={`${name} icon`}
          className={`${imgDims} object-contain rounded-xs`}
          onError={() => setFailedFaviconUrl(resolvedFavicon)}
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`${dims} bg-surface-subtle text-muted border border-border-subtle flex items-center justify-center shrink-0`}>
      <Globe size={iconSize} />
    </div>
  );
}
