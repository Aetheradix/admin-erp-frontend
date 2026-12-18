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
    <div className="flex flex-wrap items-center gap-2 border-b border-border-subtle pb-3 -mt-2">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all whitespace-nowrap',
                isActive
                  ? 'bg-primary text-white shadow-md shadow-primary/20'
                  : 'text-muted hover:text-foreground hover:bg-surface-subtle border border-transparent hover:border-border-subtle'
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
