import { motion, AnimatePresence } from 'framer-motion';
import { LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { labelVariants } from './variants';

export function SidebarFooter({ isOpen, onLogout }: { isOpen: boolean; onLogout: () => void }) {
  const { t } = useTranslation();

  return (
    <div className="p-3 border-t border-border-subtle shrink-0">
      <button
        type="button"
        onClick={onLogout}
        aria-label={t('nav.signOut')}
        className={`erp-nav-item w-full hover:!text-error ${
          isOpen ? 'justify-start gap-3 px-3' : 'justify-center px-0'
        }`}>
        <LogOut size={18} className="shrink-0" />
        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.span
              key="logout-label"
              variants={labelVariants}
              initial="closed"
              animate="open"
              exit="closed"
              className="text-[14px] font-medium overflow-hidden whitespace-nowrap">
              {t('nav.signOut')}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    </div>
  );
}
