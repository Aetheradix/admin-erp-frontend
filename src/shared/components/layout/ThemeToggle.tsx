import { memo, useCallback } from 'react';
import { Tooltip } from 'antd';
import { Moon, Sun } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import { selectDarkMode, setDarkMode } from '@/app/store/slices/settingsSlice';
import { runThemeTransition } from '@/theme/themeTransition';

export const ThemeToggle = memo(function ThemeToggle() {
  const dispatch = useAppDispatch();
  const darkMode = useAppSelector(selectDarkMode);

  const handleToggle = useCallback(() => {
    runThemeTransition(() => dispatch(setDarkMode(!darkMode)));
  }, [dispatch, darkMode]);

  const label = darkMode ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <Tooltip title={label} mouseEnterDelay={0.3}>
      <button
        type="button"
        role="switch"
        aria-checked={darkMode}
        aria-label={label}
        data-dark={darkMode ? 'true' : 'false'}
        onClick={handleToggle}
        className="erp-theme-toggle"
      >
        <span
          aria-hidden="true"
          className={`erp-theme-toggle-track-icon is-sun ${darkMode ? 'opacity-55' : 'opacity-0'}`}
        >
          <Sun size={12} strokeWidth={2} />
        </span>

        <span
          aria-hidden="true"
          className={`erp-theme-toggle-track-icon is-moon ${darkMode ? 'opacity-0' : 'opacity-55'}`}
        >
          <Moon size={12} strokeWidth={2} />
        </span>

        <span aria-hidden="true" className="erp-theme-toggle-thumb">
          <span
            className={`erp-theme-toggle-icon ${darkMode ? 'is-inactive' : 'is-active'}`}
          >
            <Sun size={13} strokeWidth={2.25} />
          </span>
          <span
            className={`erp-theme-toggle-icon ${darkMode ? 'is-active' : 'is-inactive'}`}
          >
            <Moon size={13} strokeWidth={2.25} />
          </span>
        </span>
      </button>
    </Tooltip>
  );
});
