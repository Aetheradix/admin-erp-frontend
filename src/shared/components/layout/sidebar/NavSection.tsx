import { motion, AnimatePresence } from 'framer-motion';
import { type NavItem as NavItemType } from '@/config/navItems';
import { NavItem } from './NavItem';
import { labelVariants } from './variants';

const CATEGORY_TITLE_MAP: Record<string, string> = {
  OVERVIEW: 'Overview',
  MANAGEMENT: 'Management',
  SYSTEM: 'System',
};

function CategoryLabel({ label }: { label: string }) {
  const displayLabel = CATEGORY_TITLE_MAP[label] || label;
  return (
    <div className="px-3 mb-1.5">
      <span className="erp-sidebar-group-label whitespace-nowrap">{displayLabel}</span>
    </div>
  );
}

export function NavSection({
  category,
  items,
  isOpen,
  expandedPath,
  onToggleExpanded,
  onOpenAccessControl,
}: {
  category: string;
  items: NavItemType[];
  isOpen: boolean;
  expandedPath: string | null;
  onToggleExpanded: (path: string | null) => void;
  onOpenAccessControl?: (item: NavItemType, rect: DOMRect) => void;
}) {
  if (items.length === 0) return null;

  return (
    <div className="mb-4 last:mb-0">
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key={`cat-${category}`}
            variants={labelVariants}
            initial="closed"
            animate="open"
            exit="closed"
            className="overflow-hidden">
            <CategoryLabel label={category} />
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex flex-col gap-0.5">
        {items.map((item) => (
          <NavItem
            key={item.path}
            item={item}
            isOpen={isOpen}
            expanded={expandedPath === item.path}
            onToggleExpanded={onToggleExpanded}
            onOpenAccessControl={onOpenAccessControl}
          />
        ))}
      </div>
    </div>
  );
}
