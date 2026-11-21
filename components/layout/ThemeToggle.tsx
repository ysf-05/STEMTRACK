'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export function ThemeToggle() {
  const [light, setLight] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      setLight(document.documentElement.dataset.theme === 'light'),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
  const label = light ? 'Switch to dark theme' : 'Switch to light theme';
  return (
    <button
      type="button"
      className="icon-button theme-toggle"
      aria-label={label}
      title={label}
      onClick={() => {
        const theme = light ? 'dark' : 'light';
        document.documentElement.dataset.theme = theme;
        try {
          localStorage.setItem('stemtrack-theme', theme);
        } catch {}
        setLight(!light);
      }}
    >
      {light ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
    </button>
  );
}
