import { useEffect, useState } from 'react';
import type { ERPEvent } from '@/types/models';
import { getEventDateTimes } from '../utils/eventUtils';

/** Keeps event date-based UI in sync with the next start/end boundary. */
export function useEventClock(events: ERPEvent[]): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const nextBoundary = events
      .flatMap((event) => {
        const { start, end } = getEventDateTimes(event);
        return [start?.getTime(), end?.getTime()].filter(
          (value): value is number => value !== undefined && value > now
        );
      })
      .sort((a, b) => a - b)[0];

    if (nextBoundary === undefined) return;

    const timeoutId = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(0, nextBoundary - now + 50)
    );
    return () => window.clearTimeout(timeoutId);
  }, [events, now]);

  return now;
}
