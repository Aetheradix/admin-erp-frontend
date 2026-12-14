import { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { useAuth } from '../../../../hooks/useAuth';
import { navItems, type NavItem as NavItemType } from '@/config/navItems';
import { Button } from '@/shared/components/ui/primitives/Button';
import { usePendingUsers } from '@/hooks/usePendingUsers';
// eslint-disable-next-line no-restricted-imports -- TRANSITIONAL: shared layout composes operations widgets until moved into app composition
import { useGetDMConversationsQuery } from '@/features/operations';
import { SidebarLogo } from './SidebarLogo';
import { NavSection } from './NavSection';
import { SidebarFooter } from './SidebarFooter';
import { sidebarVariants } from './variants';
import { PageAccessPanel } from './PageAccessPanel';
import {
  canAccessPage,
  isSuperAdmin,
  getUserRoles,
  normalizeRole,
  type PagePermissionMap,
} from '@/domain/permissions';
import {
  getStoredPagePermissions,
  syncRemotePermissions,
} from '@/infrastructure/permissions/permissionStorage';
import { usePermission } from '@/hooks/usePermission';
import {
  getEmployeeProfile,
  getFormConfiguration,
  calculateCompletionPercentage,
  type ProfileCompletionData,
} from '@/services/employeeProfileService';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const NAV_CATEGORIES = ['OVERVIEW', 'MANAGEMENT', 'SYSTEM'] as const;

const ROUTE_RBAC_MAP: Record<string, string> = {
  '/users': 'user:view',
  '/org/approvals': 'user:view',
  '/org': 'organization:view',
  '/teams': 'team:view',
  '/staff': 'user:view',
  '/settings/roles': 'role:view',
  '/settings/audit-log': 'audit:view',
  '/finance/payroll': 'payroll:view',
  '/finance/invoices': 'invoice:view',
  '/finance/expenses': 'expense:view',
  '/finance/audit': 'finance:manage',
  '/tasks': 'task:view',
  '/inventory': 'inventory:view',
  '/events': 'event:view',
  '/resource-booking': 'resource:view',
  '/benefits-perks': 'perk:view',
};

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user, logout } = useAuth();
  const { hasPermission, isSuperadmin: isRbacSuperadmin } = usePermission();
  const location = useLocation();
  const navigate = useNavigate();
  const { pendingUsers } = usePendingUsers();
  const pendingUsersCount = pendingUsers.length;
  const { data: dmConversations = [] } = useGetDMConversationsQuery(undefined, {
    skip: !user?.id,
  });
  const totalUnreadMessages = useMemo(
    () => dmConversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [dmConversations]
  );

  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const [configVersion, setConfigVersion] = useState(0);

  // PageAccessPanel state – tracked separately so it re-reads perms on every open
  const [accessPanelItem, setAccessPanelItem] = useState<NavItemType | null>(null);
  const [accessPanelTriggerRect, setAccessPanelTriggerRect] = useState<DOMRect | null>(null);

  const handleOpenAccessPanel = (item: NavItemType, rect: DOMRect) => {
    setAccessPanelItem(item);
    setAccessPanelTriggerRect(rect);
  };

  const handleCloseAccessPanel = () => {
    setAccessPanelItem(null);
    setAccessPanelTriggerRect(null);
    // Bump configVersion so nav re-renders with fresh permissions
    setConfigVersion((v) => v + 1);
  };

  useEffect(() => {
    // Sync remote permissions across browsers/incognito on mount
    syncRemotePermissions();

    const handleConfigChange = () => {
      setConfigVersion((v) => v + 1);
    };

    window.addEventListener('erp_config_changed', handleConfigChange);
    window.addEventListener('storage', handleConfigChange);

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel('erp_permissions_channel');
      channel.onmessage = () => {
        handleConfigChange();
      };
    } catch {
      // BroadcastChannel fallback
    }

    return () => {
      window.removeEventListener('erp_config_changed', handleConfigChange);
      window.removeEventListener('storage', handleConfigChange);
      if (channel) {
        channel.close();
      }
    };
  }, []);

  const sectionConfig = (() => {
    const saved = localStorage.getItem('erp_sections_config');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fall through
      }
    }
    return {
      maxSections: 50,
      visibleSections: {} as Record<string, boolean>,
    };
  })();

  const erpRoles = (() => {
    const saved = localStorage.getItem('erp_roles');
    if (saved) {
      try {
        return JSON.parse(saved) as any[];
      } catch {
        // fall through
      }
    }
    return [];
  })();

  const labelToPermissionKey = (label: string): string | null => {
    const lower = label.toLowerCase();
    if (lower === 'organization' || lower === 'teams' || lower === 'team') return 'users';
    if (lower === 'tasks') return 'projects';
    if (lower === 'finance') return 'finance';
    if (lower === 'inventory') return 'inventory';
    if (lower === 'settings') return 'settings';
    if (lower === 'analytics') return 'reports';
    if (lower.includes('resource')) return 'resource_booking';
    if (lower.includes('event')) return 'events';
    if (lower === 'blogs') return 'blogs';
    if (lower === 'gallery') return 'gallery';
    return null;
  };

  // Profile completion tracking to dynamically hide "Complete Profile" when 100% complete
  const [profileRefresh, setProfileRefresh] = useState(0);
  useEffect(() => {
    const handleUpdate = () => setProfileRefresh((p) => p + 1);
    window.addEventListener('aether_employee_profiles_updated', handleUpdate);
    window.addEventListener('auth_user_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('aether_employee_profiles_updated', handleUpdate);
      window.removeEventListener('auth_user_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const empProfile = useMemo<ProfileCompletionData | null>(() => {
    if (!user) return null;
    const byEmail = user.email ? getEmployeeProfile(user.email) : null;
    return byEmail ?? (user.id ? getEmployeeProfile(user.id) : null);
  }, [user?.id, user?.email, profileRefresh, configVersion]);

  const formConfig = useMemo(() => getFormConfiguration(), [configVersion]);

  const isProfileComplete = useMemo(() => {
    if (!empProfile) return false;
    return calculateCompletionPercentage(empProfile, formConfig) >= 100;
  }, [empProfile, formConfig]);

  const isSuperAdminUser = isSuperAdmin(user) || isRbacSuperadmin;

  // Page access rules are read from storage on every render so the sidebar
  // reacts to permission changes (the config listener bumps `configVersion`).
  const storedPagePermissions: PagePermissionMap = getStoredPagePermissions();

  // 1. Initial filter by base roles, global sections, and dynamic role permissions
  const filteredNavItems = navItems.filter((item) => {
    // Automatically hide Complete Profile once profile is 100% complete
    if (item.path === '/profile-completion' && isProfileComplete) {
      return false;
    }

    if (isSuperAdminUser) return true;

    // 1. Check static user role access
    const userRoles = getUserRoles(user);
    if (
      item.roles &&
      userRoles.length > 0 &&
      !item.roles.some((r) => userRoles.includes(normalizeRole(r)))
    ) {
      return false;
    }

    // 2. Global Section Toggle from Settings (never hide Settings tab itself)
    if (
      item.label !== 'Settings' &&
      sectionConfig.visibleSections &&
      sectionConfig.visibleSections[item.label] === false
    ) {
      return false;
    }

    // 3. Dynamic role permissions across multiple assigned roles (RBAC aggregation)
    const permKey = labelToPermissionKey(item.label);
    if (permKey && item.label !== 'Settings') {
      const userRoles = getUserRoles(user);
      const matchingRoleObjs = erpRoles.filter((r) =>
        userRoles.some(
          (ur) =>
            ur.toLowerCase() === (r.name || '').toLowerCase().replace(/[\s_-]/g, '') ||
            ur.toLowerCase() === (r.name || '').toLowerCase()
        )
      );
      if (matchingRoleObjs.length > 0) {
        const hasGrant = matchingRoleObjs.some(
          (r) => r.permissions && r.permissions[permKey] === true
        );
        if (!hasGrant) {
          const allDeny = matchingRoleObjs.every(
            (r) => r.permissions && r.permissions[permKey] === false
          );
          if (allDeny) return false;
        }
      }
    }

    return true;
  });

  // Render all permitted items without arbitrary truncation
  const slicedNavItems =
    sectionConfig.maxSections && sectionConfig.maxSections > 20
      ? filteredNavItems.slice(0, sectionConfig.maxSections)
      : filteredNavItems;

  // 2. Filter children and parent modules based on Page Access Permissions and RBAC
  const navItemsWithBadge = slicedNavItems
    .map((item) => {
      if (isSuperAdminUser) {
        return {
          ...item,
          badge: item.path === '/channels' ? totalUnreadMessages : item.badge,
          children: item.children?.map((child) => ({
            ...child,
            badge: child.path === '/org/approvals' ? pendingUsersCount : undefined,
          })),
        };
      }

      // If module has sub-pages, filter each child by canAccessPage and RBAC
      if (item.children && item.children.length > 0) {
        const allowedChildren = item.children
          .filter((child) => {
            if (ROUTE_RBAC_MAP[child.path]) {
              return hasPermission(ROUTE_RBAC_MAP[child.path]);
            }
            return canAccessPage(child.path, user, storedPagePermissions, child.roles?.map(String));
          })
          .map((child) => ({
            ...child,
            badge: child.path === '/org/approvals' ? pendingUsersCount : undefined,
          }));

        return {
          ...item,
          children: allowedChildren,
        };
      }

      return {
        ...item,
        badge: item.path === '/channels' ? totalUnreadMessages : item.badge,
      };
    })
    .filter((item) => {
      // Super Admin always sees all modules
      if (isSuperAdminUser) return true;

      const originalItem = navItems.find((n) => n.path === item.path && n.label === item.label);

      // If this module originally had sub-pages:
      if (originalItem?.children && originalItem.children.length > 0) {
        // If there are still accessible sub-pages, keep it!
        if (item.children && item.children.length > 0) {
          return true;
        }
        // If all sub-pages were restricted, check if the parent path itself is explicitly accessible
        if (ROUTE_RBAC_MAP[item.path]) {
          return hasPermission(ROUTE_RBAC_MAP[item.path]);
        }
        return canAccessPage(item.path, user, storedPagePermissions, item.roles?.map(String));
      }

      // Single-page module (no sub-pages, e.g. Tasks, Blogs, Gallery):
      if (ROUTE_RBAC_MAP[item.path]) {
        return hasPermission(ROUTE_RBAC_MAP[item.path]);
      }
      return canAccessPage(item.path, user, storedPagePermissions, item.roles?.map(String));
    });

  const activeDropdownItemPath = useMemo(() => {
    const matched = navItemsWithBadge.find((item) => {
      if (!item.children || item.children.length === 0) return false;
      if (location.pathname === item.path) return true;
      return item.children.some((child) =>
        child.path === item.path
          ? location.pathname === child.path
          : location.pathname === child.path ||
            (child.path !== '/' && location.pathname.startsWith(child.path + '/'))
      );
    });
    return matched ? matched.path : null;
  }, [navItemsWithBadge, location.pathname]);

  const [openDropdownPath, setOpenDropdownPath] = useState<string | null>(activeDropdownItemPath);
  const [prevPathname, setPrevPathname] = useState(location.pathname);

  if (location.pathname !== prevPathname) {
    setPrevPathname(location.pathname);
    setOpenDropdownPath(activeDropdownItemPath);
  }

  const handleToggleDropdown = (path: string, forceOpen = false) => {
    setOpenDropdownPath((prev) => {
      if (forceOpen) return path;
      return prev === path ? null : path;
    });
  };

  return (
    <motion.aside
      custom={isMobile}
      variants={sidebarVariants}
      animate={isOpen ? 'open' : 'closed'}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="fixed lg:static inset-y-0 left-0 z-40 h-full bg-[#0d0d0d] flex flex-col border-r border-white/5 overflow-hidden">
      {/* Mobile close */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="close-btn"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute top-4 right-4 lg:hidden z-50">
            <Button
              variant="ghost"
              onClick={onClose}
              className="p-2 text-white/50 hover:text-white transition-colors"
              aria-label="Close sidebar">
              <X size={20} />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <SidebarLogo isOpen={isOpen} />

      <nav
        key={`nav-config-${configVersion}`}
        className="flex-1 py-4 px-3 flex flex-col gap-2 overflow-y-auto no-scrollbar scroll-smooth">
        {NAV_CATEGORIES.map((category) => (
          <NavSection
            key={category}
            category={category}
            items={navItemsWithBadge.filter((item) => item.category === category)}
            isOpen={isOpen}
            openDropdownPath={openDropdownPath}
            onToggleDropdown={handleToggleDropdown}
            onOpenAccessControl={isSuperAdminUser ? handleOpenAccessPanel : undefined}
          />
        ))}
      </nav>

      <SidebarFooter isOpen={isOpen} onLogout={handleLogout} />

      <AnimatePresence>
        {accessPanelItem && (
          <PageAccessPanel
            key={accessPanelItem.path}
            moduleItem={navItems.find((n) => n.path === accessPanelItem.path) || accessPanelItem}
            triggerRect={accessPanelTriggerRect}
            onClose={handleCloseAccessPanel}
          />
        )}
      </AnimatePresence>
    </motion.aside>
  );
}
