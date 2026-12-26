import { useState, useTransition } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Tooltip } from 'antd';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { type NavItem as NavItemType } from '@/config/navItems';
import { labelVariants } from './variants';
import { NavTooltip } from './NavTooltip';
import { useAuth } from '@/hooks/useAuth';
import { isSuperAdmin } from '@/domain/permissions/pageAccess';

const getTranslatedLabel = (label: string, t: (key: string) => string) => {
  const map: Record<string, string> = {
    Dashboard: 'nav.dashboard',
    Projects: 'nav.projects',
    Tasks: 'nav.tasks',
    'Finance & Invoices': 'nav.finance',
    Expenses: 'nav.expenses',
    Payroll: 'nav.payroll',
    Inventory: 'nav.inventory',
    Items: 'nav.items',
    'Stock Levels': 'nav.stockLevels',
    Movements: 'nav.movements',
    Blogs: 'nav.blogs',
    Gallery: 'nav.gallery',
    System: 'nav.system',
    Analytics: 'nav.analytics',
    Overview: 'nav.overview',
    Reports: 'nav.reports',
    Settings: 'nav.settings',
    General: 'nav.general',
    'Roles & Permissions': 'nav.rolesPermissions',
    Integrations: 'nav.integrations',
    'Audit Log': 'nav.auditLog',
    'Check-In': 'nav.checkIn',
  };
  return map[label] ? t(map[label]) : label;
};

interface NavItemProps {
  item: NavItemType;
  isOpen: boolean;
  /** Accordion state owned by the Sidebar: only one module is expanded at a time. */
  expanded: boolean;
  onToggleExpanded: (path: string | null) => void;
  onOpenAccessControl?: (item: NavItemType, rect: DOMRect) => void;
}

export function NavItem({
  item,
  isOpen,
  expanded,
  onToggleExpanded,
  onOpenAccessControl,
}: NavItemProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const hasChildren = Boolean(item.children && item.children.length > 0);
  const [isHovered, setIsHovered] = useState(false);
  const [, startTransition] = useTransition();
  const superAdmin = isSuperAdmin(user);
  const showEye = superAdmin && isOpen;

  const isChildActive = (childPath: string) => {
    if (childPath === item.path) {
      return location.pathname === childPath;
    }
    return (
      location.pathname === childPath ||
      (childPath !== '/' && location.pathname.startsWith(childPath + '/'))
    );
  };

  const isAnyChildActive = hasChildren
    ? item.children!.some((child) => isChildActive(child.path))
    : false;
  const isParentExactActive = location.pathname === item.path;
  const isParentActive = isAnyChildActive || isParentExactActive;

  const handleEyeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    onOpenAccessControl?.(item, rect);
  };

  const handleParentClick = (e: React.MouseEvent) => {
    e.preventDefault();
    // Accordion: clicking the expanded module collapses it.
    if (expanded) {
      onToggleExpanded(null);
      return;
    }
    onToggleExpanded(item.path);
    const firstChild = item.children && item.children.length > 0 ? item.children[0] : null;
    startTransition(() => navigate(firstChild ? firstChild.path : item.path));
  };

  const handleChevronClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    onToggleExpanded(expanded ? null : item.path);
  };

  if (hasChildren) {
    return (
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}>
        <div className="relative flex items-center">
          <NavTooltip label={getTranslatedLabel(item.label, t)} enabled={!isOpen}>
            <button
              type="button"
              onClick={handleParentClick}
              aria-expanded={expanded}
              className={`erp-nav-item w-full ${
                isOpen ? 'justify-start gap-3 px-3' : 'justify-center px-0'
              } ${isParentActive ? 'is-active' : ''}`}>
              <item.icon size={18} className="shrink-0" />

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.span
                    key={`label-${item.path}`}
                    variants={labelVariants}
                    initial="closed"
                    animate="open"
                    exit="closed"
                    className={`text-[14px] whitespace-nowrap overflow-hidden flex-1 text-left ${
                      isParentActive ? 'font-semibold' : 'font-medium'
                    }`}>
                    {getTranslatedLabel(item.label, t)}
                  </motion.span>
                )}
              </AnimatePresence>

              {isOpen && (
                <span
                  role="button"
                  tabIndex={-1}
                  onClick={handleChevronClick}
                  className="p-1 -mr-1 rounded-[8px] transition-colors duration-150"
                  title={expanded ? 'Collapse menu' : 'Expand menu'}>
                  <ChevronRight
                    size={14}
                    className={`transition-transform duration-150 ease-out ${
                      expanded ? 'rotate-90' : 'rotate-0'
                    }`}
                  />
                </span>
              )}
            </button>
          </NavTooltip>

          {showEye && (isHovered || isParentActive) && (
            <Tooltip title="Manage page access" mouseEnterDelay={0.3}>
              <button
                type="button"
                onClick={handleEyeClick}
                aria-label={`Manage access for ${item.label}`}
                className="erp-icon-btn !w-7 !h-7 absolute right-8 top-1/2 -translate-y-1/2 z-20">
                <Eye size={13} />
              </button>
            </Tooltip>
          )}
        </div>

        <AnimatePresence initial={false}>
          {expanded && isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="overflow-hidden">
              <div className="ml-5 pl-3 erp-nav-subguide flex flex-col gap-0.5 py-1">
                {item.children!.map((child) => {
                  const active = isChildActive(child.path);
                  return (
                    <NavLink
                      key={child.path}
                      to={child.path}
                      end={child.path === item.path}
                      className={`erp-nav-subitem ${active ? 'is-active' : ''}`}>
                      <span className="truncate">{getTranslatedLabel(child.label, t)}</span>

                      {child.badge !== undefined && child.badge > 0 && (
                        <span className="ml-2 rounded-full bg-error px-2 py-0.5 text-xs font-semibold text-white leading-none">
                          {child.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}>
      <NavTooltip label={getTranslatedLabel(item.label, t)} enabled={!isOpen}>
        <NavLink
          to={item.path}
          end={item.path === '/'}
          aria-label={`Navigate to ${item.label}`}
          className={({ isActive }) =>
            `erp-nav-item ${isOpen ? 'justify-start gap-3 px-3' : 'justify-center px-0'} ${
              isActive ? 'is-active' : ''
            }`
          }>
          {({ isActive }) => (
            <>
              <item.icon size={18} className="shrink-0" />

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.span
                    key={`label-${item.path}`}
                    variants={labelVariants}
                    initial="closed"
                    animate="open"
                    exit="closed"
                    className={`text-[14px] whitespace-nowrap overflow-hidden flex-1 text-left ${
                      isActive ? 'font-semibold' : 'font-medium'
                    }`}>
                    {getTranslatedLabel(item.label, t)}
                  </motion.span>
                )}
              </AnimatePresence>

              {item.badge !== undefined && item.badge > 0 && isOpen && (
                <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground leading-none">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}

              {item.badge !== undefined && item.badge > 0 && !isOpen && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary" />
              )}
            </>
          )}
        </NavLink>
      </NavTooltip>

      {showEye && (isHovered || isParentExactActive) && (
        <Tooltip title={`Manage access for ${item.label}`} mouseEnterDelay={0.3}>
          <button
            type="button"
            onClick={handleEyeClick}
            aria-label={`Manage access for ${item.label}`}
            className="erp-icon-btn !w-7 !h-7 absolute right-2 top-1/2 -translate-y-1/2 z-20">
            <Eye size={13} />
          </button>
        </Tooltip>
      )}
    </div>
  );
}
