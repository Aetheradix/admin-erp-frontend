import { type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldAlert, ArrowLeft, LayoutDashboard } from 'lucide-react';
import { useAuth } from '@/features/auth';
import { usePermission } from '@/features/permissions';
import { Forbidden403Page } from '@/shared/components/feedback/Forbidden403Page';
import { canAccessPage, isSuperAdmin, AVAILABLE_ROLES, normalizeRole } from '@/domain/permissions';
import { getStoredPagePermissions } from '@/infrastructure/permissions/permissionStorage';
import { navItems } from '@/config/navItems';

interface PageAccessGuardProps {
  children: ReactNode;
}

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
  '/projects': 'task:view',
  '/inventory': 'inventory:view',
  '/events': 'event:view',
  '/resource-booking': 'resource:view',
  '/benefits-perks': 'perk:view',
};

/**
 * Wraps page routes to enforce page-level RBAC.
 * Super Admin always has full access.
 * Other roles are checked against dynamic RBAC permissions, saved page permissions, or navItem defaults.
 */
export function PageAccessGuard({ children }: PageAccessGuardProps) {
  const { user } = useAuth();
  const { hasPermission, isSuperadmin: isRbacSuperadmin } = usePermission();
  const location = useLocation();
  const navigate = useNavigate();

  // Super Admin bypasses all checks
  if (isSuperAdmin(user) || isRbacSuperadmin) {
    return <>{children}</>;
  }

  // Find the current pathname's default roles from navItems for context
  const currentPath = location.pathname;

  // RBAC permission check: sort by length descending to match most specific sub-path first
  const matchedRbacKey = Object.keys(ROUTE_RBAC_MAP)
    .filter((prefix) => currentPath === prefix || currentPath.startsWith(prefix + '/'))
    .sort((a, b) => b.length - a.length)[0];

  if (matchedRbacKey) {
    if (!hasPermission(ROUTE_RBAC_MAP[matchedRbacKey])) {
      return <Forbidden403Page />;
    }
    // Explicitly allowed by dynamic RBAC matrix
    return <>{children}</>;
  }

  // Get default roles from the matching navItem child or parent
  let defaultRoles: string[] | undefined;
  for (const item of navItems) {
    if (item.children && item.children.length > 0) {
      // 1. Exact match child first!
      const exactChild = item.children.find((c) => c.path === currentPath);
      if (exactChild) {
        defaultRoles = exactChild.roles?.map(String);
        break;
      }
      // 2. Longest matching sub-path child
      const matchingChild = [...item.children]
        .filter((c) => c.path !== '/' && currentPath.startsWith(c.path + '/'))
        .sort((a, b) => b.path.length - a.path.length)[0];
      if (matchingChild) {
        defaultRoles = matchingChild.roles?.map(String);
        break;
      }
    }
    if (item.path === currentPath) {
      defaultRoles = item.roles?.map(String);
      break;
    }
    if (item.path && item.path !== '/' && currentPath.startsWith(item.path + '/')) {
      defaultRoles = item.roles?.map(String);
    }
  }

  // Explicit route fallbacks if not directly in navItems
  if (!defaultRoles) {
    if (currentPath.startsWith('/users')) {
      defaultRoles = ['SuperAdmin', 'Admin', 'HrAdmin'];
    } else if (currentPath === '/org/approvals' || currentPath.startsWith('/org/approvals/')) {
      defaultRoles = ['SuperAdmin', 'Admin', 'HrAdmin'];
    } else if (currentPath.startsWith('/org')) {
      defaultRoles = ['SuperAdmin', 'Admin', 'HrAdmin', 'FinanceAdmin', 'Employee'];
    } else if (
      currentPath.startsWith('/teams') ||
      currentPath.startsWith('/staff') ||
      currentPath.startsWith('/projects')
    ) {
      defaultRoles = ['SuperAdmin', 'Admin', 'HrAdmin', 'FinanceAdmin', 'Employee'];
    } else if (currentPath.startsWith('/settings')) {
      defaultRoles = ['SuperAdmin', 'Admin'];
    } else if (currentPath.startsWith('/analytics')) {
      defaultRoles = ['SuperAdmin', 'Admin'];
    }
  }

  // Check access
  const hasAccess = canAccessPage(currentPath, user, getStoredPagePermissions(), defaultRoles);

  if (!hasAccess) {
    const userRoleLabel =
      AVAILABLE_ROLES.find((r) => normalizeRole(r.id) === normalizeRole(user?.role || ''))?.label ||
      user?.role ||
      'your role';

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col items-center justify-center min-h-[70vh] text-center px-6">
        {/* Icon */}
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1, type: 'spring', bounce: 0.4 }}
          className="w-24 h-24 rounded-3xl bg-error/10 border border-error/20 flex items-center justify-center mb-8 shadow-[0_0_40px_rgba(225,29,72,0.12)]">
          <ShieldAlert size={40} className="text-error" />
        </motion.div>

        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}>
          <h1 className="text-3xl font-black text-foreground mb-2 tracking-tight">
            Access Restricted
          </h1>
          <p className="text-muted-foreground text-base leading-relaxed max-w-md mx-auto">
            The page{' '}
            <code className="font-mono text-sm px-2 py-0.5 rounded-md bg-surface-subtle border border-border-subtle text-foreground">
              {currentPath}
            </code>{' '}
            is not accessible for <strong>{userRoleLabel}</strong>.
          </p>
          <p className="text-muted text-sm mt-2">
            Contact your Super Admin to request access to this page.
          </p>
        </motion.div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.35 }}
          className="flex items-center gap-3 mt-10">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border-subtle bg-surface-subtle text-foreground text-sm font-semibold hover:bg-surface-elevated transition-colors">
            <ArrowLeft size={16} />
            Go Back
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-hover shadow-[0_0_15px_rgba(232,88,58,0.25)] transition-all duration-200">
            <LayoutDashboard size={16} />
            Go to Dashboard
          </button>
        </motion.div>
      </motion.div>
    );
  }

  return <>{children}</>;
}
