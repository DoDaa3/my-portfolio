'use client';

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { LEGACY_THEME_KEYS, THEME_KEY } from '@/lib/theme';

interface ThemeContextValue {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const readStoredTheme = () => {
  try {
    return localStorage.getItem(THEME_KEY) !== 'light';
  } catch {
    return true;
  }
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Dark until mounted: the inline script in layout.tsx already set the class before paint
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    setDarkMode(readStoredTheme());
    try {
      LEGACY_THEME_KEYS.forEach((key) => localStorage.removeItem(key));
    } catch {
      // ignore
    }
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ darkMode, toggleDarkMode }}>
      {/* Every motion animation follows the visitor's reduced-motion setting */}
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
