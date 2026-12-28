import { useState, useCallback, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { navItems, hasAccess, type UserRole } from '@/config/navItems';
import { useAuth } from './useAuth';
import type { LucideIcon } from 'lucide-react';
import { UserRound } from 'lucide-react';
import { useGetUsersQuery } from '@/features/employees';

export const SEARCH_CATEGORY_ORDER = ['OVERVIEW', 'MANAGEMENT', 'PEOPLE', 'SYSTEM', 'OTHER'];

export interface SearchResult {
  label: string;
  path: string;
  description?: string;
  icon: LucideIcon;
  category: string;
  parentLabel?: string;
}

/**
 * Flatten navItems (including children) into a single searchable list,
 * filtered by the current user's role.
 */
function buildSearchableItems(userRole: UserRole | undefined): SearchResult[] {
  const items: SearchResult[] = [];
  const canonicalRole = userRole
    ? navItems.flatMap((nav) => [
        ...(nav.roles ?? []),
        ...(nav.children ?? []).flatMap((child) => child.roles ?? []),
      ]).find((role) => role.toLowerCase() === String(userRole).trim().toLowerCase())
    : undefined;
  if (userRole && !canonicalRole) return items;

  for (const nav of navItems) {
    if (!canonicalRole || hasAccess(nav.roles, canonicalRole)) {
      items.push({
        label: nav.label,
        path: nav.path,
        description: nav.description,
        icon: nav.icon,
        category: nav.category || 'OTHER',
      });
    }

    if (nav.children) {
      for (const child of nav.children) {
        if (canonicalRole && !hasAccess(child.roles ?? nav.roles, canonicalRole)) continue;
        items.push({
          label: child.label,
          path: child.path,
          description: nav.description,
          icon: nav.icon,
          category: nav.category || 'OTHER',
          parentLabel: nav.label,
        });
      }
    }
  }

  return items;
}

function fuzzyMatch(text: string, query: string): boolean {
  const normalize = (value: string) => value.toLocaleLowerCase().trim().replace(/\s+/g, ' ');
  const haystack = normalize(text);
  return normalize(query).split(' ').every((word) => haystack.includes(word));
}

export function useGlobalSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, updateQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const setQuery = useCallback((value: string) => {
    updateQuery(value);
    setActiveIndex(0);
  }, []);
  const navigate = useNavigate();
  const { user } = useAuth();

  const allItems = useMemo(
    () => buildSearchableItems(user?.role as UserRole | undefined),
    [user?.role]
  );

  const canSearchPeople = allItems.some((item) => item.path === '/staff');
  const [personQuery, setPersonQuery] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setPersonQuery(query.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [query]);
  const { data: staff = [], isFetching: peopleLoading, isError: peopleError } = useGetUsersQuery(
    undefined,
    { skip: !isOpen || !canSearchPeople || personQuery.length < 2 }
  );

  const results = useMemo(() => {
    if (!query.trim()) return allItems;

    const pages = allItems.filter((item) =>
      fuzzyMatch([item.label, item.description, item.parentLabel, item.category, item.path].join(' '), query)
    );
    if (!canSearchPeople || personQuery !== query.trim() || personQuery.length < 2) return pages;
    const people: SearchResult[] = staff
      .filter((member) => fuzzyMatch([member.name, member.username, member.email, member.designation, member.department].join(' '), personQuery))
      .slice(0, 10)
      .map((member) => {
        const name = member.username || member.name || member.email;
        return {
          label: name,
          path: `/staff?${new URLSearchParams({ search: name }).toString()}`,
          description: [member.designation, member.department].filter(Boolean).join(' · '),
          icon: UserRound,
          category: 'PEOPLE',
        };
      });
    return [...pages, ...people];
  }, [query, allItems, canSearchPeople, personQuery, staff]);

  // Group results by category for display
  const groupedResults = useMemo(() => {
    const groups: Record<string, SearchResult[]> = {};
    for (const item of results) {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    }
    return groups;
  }, [results]);

  // Flat list for arrow key navigation (same order as grouped render)
  const flatResults = useMemo(() => {
    const flat: SearchResult[] = [];
    for (const cat of SEARCH_CATEGORY_ORDER) {
      if (groupedResults[cat]) flat.push(...groupedResults[cat]);
    }
    return flat;
  }, [groupedResults]);

  const open = useCallback(() => {
    setIsOpen(true);
    setQuery('');
    setActiveIndex(0);
  }, [setQuery]);

  const close = useCallback(() => {
    setIsOpen(false);
    setQuery('');
    setActiveIndex(0);
  }, [setQuery]);

  const selectItem = useCallback(
    (item: SearchResult) => {
      navigate(item.path);
      close();
    },
    [navigate, close]
  );

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % (flatResults.length || 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev <= 0 ? (flatResults.length || 1) - 1 : prev - 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (flatResults[activeIndex]) {
          selectItem(flatResults[activeIndex]);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    },
    [flatResults, activeIndex, selectItem, close]
  );

  // Global Ctrl+K / ⌘+K shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) {
          close();
        } else {
          open();
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, open, close]);

  return {
    isOpen,
    open,
    close,
    query,
    setQuery,
    groupedResults,
    flatResults,
    activeIndex,
    setActiveIndex,
    onKeyDown,
    selectItem,
    peopleLoading: canSearchPeople && query.trim().length >= 2 && (personQuery !== query.trim() || peopleLoading),
    peopleError: canSearchPeople && personQuery === query.trim() && personQuery.length >= 2 && peopleError,
  };
}
