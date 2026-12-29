import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

export function useStaffFilters() {
  const [params, setParams] = useSearchParams();
  const searchQuery = params.get('search') ?? '';
  const setSearchQuery = useCallback((value: string) => {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (value) next.set('search', value);
      else next.delete('search');
      return next;
    }, { replace: true });
  }, [setParams]);
  const [activeDepartment, setActiveDepartment] = useState('All');
  const [activeStatus, setActiveStatus] = useState('All');

  return {
    searchQuery,
    setSearchQuery,
    activeDepartment,
    setActiveDepartment,
    activeStatus,
    setActiveStatus,
  };
}
