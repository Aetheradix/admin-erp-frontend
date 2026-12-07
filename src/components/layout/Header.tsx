import { Avatar, Button, Space, Tooltip } from 'antd';
import { Menu, Search, Settings, Sparkles } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { SearchBar } from '@/components/ui/composed/SearchBar';
import { useGlobalSearch } from '@/hooks/useGlobalSearch';
import { EventNotificationDropdown } from './EventNotificationDropdown';

interface HeaderProps {
  onMenuClick?: () => void;
  onCopilotClick?: () => void;
}

export default function Header({ onMenuClick, onCopilotClick }: HeaderProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const search = useGlobalSearch();

  return (
    <header className="app-header relative h-16 w-full flex items-center justify-between px-3 sm:px-5 lg:px-6 z-20 bg-background border-b border-border-subtle">
      <div className="flex items-center gap-3 w-full max-w-2xl min-w-0">
        <Tooltip title="Toggle navigation">
          <Button
            type="text"
            icon={<Menu size={18} />}
            onClick={onMenuClick}
            aria-label="Toggle navigation menu"
            className="!h-9 !w-9 !min-w-9 !text-muted"
          />
        </Tooltip>
        <div className="hidden md:block flex-1 min-w-0">
          <SearchBar
            isOpen={search.isOpen}
            open={search.open}
            close={search.close}
            query={search.query}
            setQuery={search.setQuery}
            groupedResults={search.groupedResults}
            flatResults={search.flatResults}
            activeIndex={search.activeIndex}
            setActiveIndex={search.setActiveIndex}
            onKeyDown={search.onKeyDown}
            selectItem={search.selectItem}
          />
        </div>
        <Tooltip title="Search (Ctrl K)">
          <Button
            type="text"
            icon={<Search size={17} />}
            onClick={search.open}
            aria-label="Search"
            className="md:!hidden !h-9 !w-9 !min-w-9 !text-muted"
          />
        </Tooltip>
      </div>

      <Space size={6} className="ml-3 shrink-0">
        <Tooltip title="Aether Copilot">
          <Button
            type="text"
            icon={<Sparkles size={17} />}
            onClick={onCopilotClick}
            aria-label="Open Aether Copilot"
            className="!h-9 !w-9 !min-w-9 !text-primary"
          />
        </Tooltip>
        <Tooltip title="Settings">
          <Button
            type="text"
            icon={<Settings size={17} />}
            onClick={() => navigate('/settings')}
            aria-label="Settings"
            className="hidden sm:inline-flex !h-9 !w-9 !min-w-9 !text-muted"
          />
        </Tooltip>
        <EventNotificationDropdown />
        <div className="h-6 w-px bg-border-subtle mx-1" aria-hidden="true" />
        <Tooltip title={`${user?.username || 'My'} profile`}>
          <Button
            type="text"
            onClick={() => navigate('/profile')}
            aria-label="View user profile"
            className="!h-9 !px-1.5">
            <span className="hidden sm:inline text-xs font-medium text-foreground max-w-32 truncate">
              {user?.username || 'My profile'}
            </span>
            <Avatar
              size={28}
              src={
                user?.image_url ||
                `https://api.dicebear.com/7.x/notionists/svg?seed=${user?.username || 'Felix'}`
              }
            />
          </Button>
        </Tooltip>
      </Space>
      {search.isOpen && (
        <div className="absolute left-0 top-full z-30 w-full border-b border-border-subtle bg-background p-3 shadow-md md:hidden">
          <SearchBar
            isOpen={search.isOpen}
            open={search.open}
            close={search.close}
            query={search.query}
            setQuery={search.setQuery}
            groupedResults={search.groupedResults}
            flatResults={search.flatResults}
            activeIndex={search.activeIndex}
            setActiveIndex={search.setActiveIndex}
            onKeyDown={search.onKeyDown}
            selectItem={search.selectItem}
            className="max-w-none"
          />
        </div>
      )}
    </header>
  );
}
