import { motion, AnimatePresence } from 'framer-motion';
import { labelVariants } from './variants';
import { ARXLogo } from '@/config/arx-logo';
// eslint-disable-next-line no-restricted-imports -- TRANSITIONAL: shared layout composes feature widgets until this composition moves into the app layer
import { useGetAttendanceStatusQuery } from '@/features/attendance';

export function SidebarLogo({ isOpen }: { isOpen: boolean }) {
  const { data: attendanceStatus } = useGetAttendanceStatusQuery();
  const isCheckedIn = attendanceStatus?.status === 'checked-in';
  const isOnBreak = !!attendanceStatus?.onBreak;

  return (
    <div
      className={`app-sidebar-header h-16 flex items-center border-b border-border-subtle shrink-0 ${
        isOpen ? 'px-3.5 gap-3 justify-start' : 'px-2 justify-center'
      }`}>
      <div
        className={`shrink-0 rounded-[10px] bg-surface-elevated border border-border-subtle flex items-center justify-center transition-colors duration-150 ${
          isOpen ? 'w-12 h-11 p-1.5 sm:w-[52px] sm:h-12' : 'w-10 h-10 p-1.5'
        }`}>
        <ARXLogo
          isCheckedIn={isCheckedIn}
          isOnBreak={isOnBreak}
          className="w-full h-full text-foreground"
        />
      </div>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.span
            key="logo-text"
            variants={labelVariants}
            initial="closed"
            animate="open"
            exit="closed"
            className="text-[15px] font-semibold tracking-tight text-foreground whitespace-nowrap overflow-hidden">
            Aetheradix <span className="text-muted font-medium">ERP</span>
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
