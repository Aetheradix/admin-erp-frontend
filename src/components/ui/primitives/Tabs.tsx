import { cn } from '@/utils/cn';

interface TabsProps {
  items: readonly string[];
  activeItem: string;
  onItemChange: (item: string) => void;
  className?: string;
}

export const Tabs = ({ items, activeItem, onItemChange, className }: TabsProps) => {
  return (
    <div
      className={cn(
        'flex gap-1.5 p-0 border-none bg-transparent list-none m-0 flex-wrap',
        className
      )}>
      {items.map((item) => {
        const isActive = item === activeItem;
        return (
          <button
            key={item}
            type="button"
            onClick={() => onItemChange(item)}
            className={cn(
              'px-3.5 h-8 rounded-[10px] text-[13px] transition-colors duration-150 shrink-0 border border-transparent cursor-pointer inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              isActive
                ? 'bg-primary-soft text-primary font-semibold'
                : 'bg-transparent text-muted font-medium hover:text-foreground hover:bg-surface-hover'
            )}>
            {item}
          </button>
        );
      })}
    </div>
  );
};
