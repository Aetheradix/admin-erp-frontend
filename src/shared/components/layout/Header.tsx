import { Avatar, Progress, Space, Tooltip } from 'antd';
import { Menu, Search, Settings, Sparkles } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { SearchBar } from '@/shared/components/ui/composed/SearchBar';
import { useGlobalSearch } from '@/hooks/useGlobalSearch';
import { resolveImageUrl } from '@/utils/imageUrl';
import { EventNotificationDropdown } from './EventNotificationDropdown';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  onMenuClick?: () => void;
  onCopilotClick?: () => void;
  profileCompletionPct?: number;
  onOpenProfileModal?: () => void;
}

export default function Header({
  onMenuClick,
  onCopilotClick,
  profileCompletionPct,
  onOpenProfileModal,
}: HeaderProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const search = useGlobalSearch();

  return (
    <header className="app-header relative h-16 w-full flex items-center justify-between px-3 sm:px-5 lg:px-6 z-20 bg-background border-b border-border-subtle">
      <div className="flex items-center gap-3 w-full max-w-2xl min-w-0">
        <Tooltip title="Toggle navigation" mouseEnterDelay={0.3}>
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Toggle navigation menu"
            className="erp-icon-btn shrink-0">
            <Menu size={18} />
          </button>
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
        <Tooltip title="Search (Ctrl+K)" mouseEnterDelay={0.3}>
          <button
            type="button"
            onClick={search.isOpen ? search.close : search.open}
            aria-label="Search"
            className="erp-icon-btn md:hidden shrink-0">
            <Search size={17} />
          </button>
        </Tooltip>
      </div>

      <Space size={6} className="ml-3 shrink-0 items-center">
        {profileCompletionPct !== undefined && profileCompletionPct < 100 && (
          <Tooltip
            title={`Profile ${profileCompletionPct}% complete. Click to finish`}
            mouseEnterDelay={0.3}>
            <button
              type="button"
              onClick={onOpenProfileModal}
              aria-label={`Profile ${profileCompletionPct}% complete`}
              className="h-9 px-2.5 rounded-[10px] border border-border-subtle bg-surface-elevated hover:bg-surface-hover hover:border-border-strong transition-colors duration-150 flex items-center gap-2 cursor-pointer">
              <Progress
                type="circle"
                percent={profileCompletionPct}
                size={20}
                strokeWidth={11}
                showInfo={false}
                strokeColor="var(--accent)"
                railColor="var(--bg-toggle-off)"
              />
              <span className="hidden sm:inline text-[13px] font-medium text-foreground tabular-nums">
                {profileCompletionPct}%
              </span>
            </button>
          </Tooltip>
        )}
        <Tooltip title="Aether Copilot" mouseEnterDelay={0.3}>
          <button
            type="button"
            onClick={onCopilotClick}
            aria-label="Open Aether Copilot"
            className="erp-icon-btn">
            <Sparkles size={17} />
          </button>
        </Tooltip>
        <ThemeToggle />
        <Tooltip title="Settings" mouseEnterDelay={0.3}>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            aria-label="Settings"
            className="erp-icon-btn hidden sm:inline-flex">
            <Settings size={17} />
          </button>
        </Tooltip>
        <EventNotificationDropdown />
        <div className="h-5 w-px bg-border-subtle mx-1" aria-hidden="true" />
        <Tooltip title={`${user?.username || 'My'} profile`} mouseEnterDelay={0.3}>
          <button
            type="button"
            onClick={() => navigate('/profile')}
            aria-label="View user profile"
            className="h-9 px-2 rounded-[10px] hover:bg-surface-hover transition-colors duration-150 flex items-center gap-2 cursor-pointer">
            <span className="hidden sm:inline text-[13.5px] font-medium text-foreground max-w-36 truncate">
              {user?.username || 'My profile'}
            </span>
            <Avatar
              size={28}
              src={
                resolveImageUrl(user?.image_url) ||
                `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(user?.username || 'Felix')}`
              }
            />
          </button>
        </Tooltip>
      </Space>
      {search.isOpen && (
        <div className="absolute left-0 top-full z-30 w-full border-b border-border-subtle bg-background p-3 md:hidden">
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
