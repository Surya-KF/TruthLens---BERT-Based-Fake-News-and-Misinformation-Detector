import { Sun, Moon, Type, PauseCircle } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const ThemeToggle = () => {
  const { theme, toggleTheme, largeText, toggleLargeText, calmMode, toggleCalmMode } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div
      className="fixed bottom-4 right-4 z-[9999] flex items-center gap-1 p-1 rounded-full border border-pro-border bg-pro-surface/95 shadow-md backdrop-blur-md"
      role="group"
      aria-label="Reading and display settings"
    >
      <button
        type="button"
        onClick={toggleLargeText}
        aria-pressed={largeText}
        title={largeText ? 'Switch to standard text size' : 'Switch to larger easy-reading text'}
        aria-label={largeText ? 'Switch to standard text size' : 'Switch to larger easy-reading text'}
        className={`min-h-[44px] px-3.5 rounded-full flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
          largeText
            ? 'bg-pro-text text-pro-bg'
            : 'text-pro-sub hover:text-pro-text hover:bg-pro-card'
        }`}
      >
        <Type className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{largeText ? 'Large Text' : 'Text'}</span>
      </button>

      <button
        type="button"
        onClick={toggleCalmMode}
        aria-pressed={calmMode}
        title={calmMode ? 'Turn animations back on' : 'Calm mode (reduce motion)'}
        aria-label={calmMode ? 'Turn animations back on' : 'Calm mode (reduce motion)'}
        className={`min-h-[44px] px-3.5 rounded-full flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
          calmMode
            ? 'bg-pro-text text-pro-bg'
            : 'text-pro-sub hover:text-pro-text hover:bg-pro-card'
        }`}
      >
        <PauseCircle className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{calmMode ? 'Calm On' : 'Calm'}</span>
      </button>

      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
        title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
        className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-pro-sub hover:text-pro-text hover:bg-pro-card transition-colors cursor-pointer"
      >
        {isDark ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
      </button>
    </div>
  );
};

export default ThemeToggle;
