import { NavLink } from 'react-router-dom';
import { BookmarkCheck, CalendarDays, ClipboardList, LayoutGrid } from 'lucide-react';
import { cn } from '@/utils/cn';

const NAV_ITEMS = [
  { to: '/resource-booking', label: 'Resources Overview', icon: LayoutGrid, end: true },
  { to: '/resource-booking/calendar', label: 'Booking Calendar', icon: CalendarDays, end: false },
  { to: '/resource-booking/my-bookings', label: 'My Bookings', icon: BookmarkCheck, end: false },
  { to: '/resource-booking/all', label: 'All Bookings', icon: ClipboardList, end: false },
];

const ResourceBookingNav = () => {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-surface-elevated border border-border-subtle shadow-soft">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap',
                isActive
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted hover:text-foreground hover:bg-surface-subtle'
              )
            }>
            <Icon size={15} />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </div>
  );
};

export default ResourceBookingNav;

