import { useState } from 'react';

export function ProbeStorage({ tab }: { tab: string | null }) {
  const [active, setActive] = useState('home');
  if (tab && tab !== active) {
    setActive(tab);
    try {
      sessionStorage.setItem('probe_key', tab);
    } catch {
      // storage unavailable
    }
  }
  return <span>{active}</span>;
}

export function ProbeLocal({ tab }: { tab: string | null }) {
  const [active, setActive] = useState('home');
  if (tab && tab !== active) {
    setActive(tab);
    localStorage.setItem('probe_key2', tab);
  }
  return <span>{active}</span>;
}
