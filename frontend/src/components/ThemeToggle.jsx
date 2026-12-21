import { Sun, Moon, Type, PauseCircle } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const ThemeToggle = ({ className = '' }) => {
  const { theme, toggleTheme, largeText, toggleLargeText, calmMode, toggleCalmMode } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div
      className={`inline-flex items-center gap-1 p-1 rounded-xl border border-pro-border bg-pro-surface shadow-sm ${className}`}
      role="group"
      aria-label="Theme and reading settings"
    >
      <button
        type="button"
        onClick={toggleLargeText}
        aria-pressed={largeText}
        title={largeText ? 'Switch to standard text size' : 'Switch to larger easy-reading text'}
        aria-label={largeText ? 'Switch to standard text size' : 'Switch to larger easy-reading text'}
        className={`min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
          largeText
            ? 'bg-pro-text text-pro-bg'
            : 'text-pro-sub hover:text-pro-text hover:bg-pro-card'
        }`}
      >
        <Type className="w-4 h-4 shrink-0" />
        <span className="hidden md:inline">{largeText ? 'Large Text' : 'Text'}</span>
      </button>

      <button
        type="button"
        onClick={toggleCalmMode}
        aria-pressed={calmMode}
        title={calmMode ? 'Turn animations back on' : 'Calm mode (reduce motion)'}
        aria-label={calmMode ? 'Turn animations back on' : 'Calm mode (reduce motion)'}
        className={`min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
          calmMode
            ? 'bg-pro-text text-pro-bg'
            : 'text-pro-sub hover:text-pro-text hover:bg-pro-card'
        }`}
      >
        <PauseCircle className="w-4 h-4 shrink-0" />
        <span className="hidden md:inline">{calmMode ? 'Calm On' : 'Calm'}</span>
      </button>

      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
        title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
        className="min-w-[44px] min-h-[44px] px-2.5 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold text-pro-sub hover:text-pro-text hover:bg-pro-card transition-colors cursor-pointer"
      >
        {isDark ? <Sun className="w-4 h-4 text-tech-amber shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
        <span className="hidden xl:inline">{isDark ? 'Light' : 'Dark'}</span>
      </button>
    </div>
  );
};

export default ThemeToggle;
