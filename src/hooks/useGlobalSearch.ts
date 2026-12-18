import { useState, useCallback, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { navItems } from '@/config/navItems';
import {
  canAccessPage,
  getRouteRequiredPermission,
  isSuperAdmin,
} from '@/domain/permissions/pageAccess';
import {
  getStoredPagePermissions,
  getStoredSectionVisibility,
} from '@/infrastructure/permissions/permissionStorage';
import { useAuth } from './useAuth';
import { usePermission } from './usePermission';
import type { LucideIcon } from 'lucide-react';

export interface SearchResult {
  label: string;
  path: string;
  description?: string;
  icon: LucideIcon;
  category: string;
  parentLabel?: string;
}

function fuzzyMatch(text: string, query: string): boolean {
  return text.toLowerCase().includes(query.toLowerCase());
}

export function useGlobalSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQueryState] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { hasPermission, isSuperadmin: isRbacSuperadmin } = usePermission();

  const setQuery = useCallback((next: string) => {
    setQueryState(next);
    setActiveIndex(0);
  }, []);

  const allItems = useMemo(() => {
    const items: SearchResult[] = [];
    const superUser = isSuperAdmin(user) || isRbacSuperadmin;
    const storedPagePermissions = getStoredPagePermissions();
    const visibleSections = getStoredSectionVisibility();

    const canSeePath = (path: string, roles?: readonly string[]) => {
      if (superUser) return true;
      const rbacPerm = getRouteRequiredPermission(path);
      if (rbacPerm) {
        if (!hasPermission(rbacPerm)) return false;
        if (Array.isArray(storedPagePermissions[path])) {
          return canAccessPage(path, user, storedPagePermissions, roles?.map(String));
        }
        return true;
      }
      return canAccessPage(path, user, storedPagePermissions, roles?.map(String));
    };

    for (const nav of navItems) {
      if (!superUser && nav.label !== 'Settings' && visibleSections[nav.label] === false) {
        continue;
      }

      if (nav.children && nav.children.length > 0) {
        const visibleChildren = nav.children.filter((child) => canSeePath(child.path, child.roles));
        if (visibleChildren.length === 0 && !canSeePath(nav.path, nav.roles)) {
          continue;
        }
        if (canSeePath(nav.path, nav.roles)) {
          items.push({
            label: nav.label,
            path: nav.path,
            description: nav.description,
            icon: nav.icon,
            category: nav.category || 'OTHER',
          });
        }
        for (const child of visibleChildren) {
          items.push({
            label: child.label,
            path: child.path,
            description: nav.description,
            icon: nav.icon,
            category: nav.category || 'OTHER',
            parentLabel: nav.label,
          });
        }
      } else if (canSeePath(nav.path, nav.roles)) {
        items.push({
          label: nav.label,
          path: nav.path,
          description: nav.description,
          icon: nav.icon,
          category: nav.category || 'OTHER',
        });
      }
    }

    return items;
  }, [user, isRbacSuperadmin, hasPermission]);

  const results = useMemo(() => {
    if (!query.trim()) return allItems;

    return allItems.filter(
      (item) =>
        fuzzyMatch(item.label, query) ||
        fuzzyMatch(item.description || '', query) ||
        fuzzyMatch(item.parentLabel || '', query) ||
        fuzzyMatch(item.category, query)
    );
  }, [query, allItems]);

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
    const order = ['OVERVIEW', 'MANAGEMENT', 'SYSTEM', 'OTHER'];
    for (const cat of order) {
      if (groupedResults[cat]) flat.push(...groupedResults[cat]);
    }
    return flat;
  }, [groupedResults]);

  const open = useCallback(() => {
    setIsOpen(true);
    setQueryState('');
    setActiveIndex(0);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    setQueryState('');
    setActiveIndex(0);
  }, []);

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
  };
}
