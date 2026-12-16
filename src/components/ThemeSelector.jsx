import React from 'react';
import { useTheme } from './ThemeContext';
import { Sun, Moon } from 'lucide-react';

// HIG segmented control: 32px track, 44px hit region per segment
export default function ThemeSelector() {
  const { themeMode, setThemeMode } = useTheme();

  const options = [
    { mode: 'auto', label: 'Auto (sistem)', content: <span className="text-footnote font-medium leading-none">Auto</span> },
    { mode: 'light', label: 'Luminos', content: <Sun className="w-4 h-4" /> },
    { mode: 'dark', label: 'Întunecat', content: <Moon className="w-4 h-4" /> },
  ];

  return (
    <div className="inline-flex items-center gap-0.5 p-0.5 rounded-[9px] bg-fill" role="radiogroup" aria-label="Aspect">
      {options.map(({ mode, label, content }) => (
        <button
          key={mode}
          type="button"
          role="radio"
          aria-checked={themeMode === mode}
          aria-label={label}
          title={label}
          onClick={() => setThemeMode(mode)}
          className={`relative min-w-11 h-8 px-2 rounded-[7px] flex items-center justify-center text-label transition-colors before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] ${
            themeMode === mode ? 'bg-cell shadow-[0_1px_2px_rgba(0,0,0,0.12),0_3px_8px_rgba(0,0,0,0.06)] dark:bg-[#636366]' : ''
          }`}
        >
          {content}
        </button>
      ))}
    </div>
  );
}
