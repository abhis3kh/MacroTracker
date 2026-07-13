"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_THEME,
  THEME_STORAGE_KEY,
  isThemeId,
  type ThemeId,
} from "@/lib/themes";

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_THEME,
  setTheme: () => {},
});

const TRANSITION_CLASS = "theme-transitioning";
const TRANSITION_DURATION_MS = 280;
let transitionTimeout: number | undefined;

function applyTheme(theme: ThemeId, animate = false) {
  const root = document.documentElement;

  if (animate) {
    root.classList.add(TRANSITION_CLASS);
    if (transitionTimeout) window.clearTimeout(transitionTimeout);
  }

  root.setAttribute("data-theme", theme);

  if (animate) {
    transitionTimeout = window.setTimeout(() => {
      root.classList.remove(TRANSITION_CLASS);
      transitionTimeout = undefined;
    }, TRANSITION_DURATION_MS);
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(DEFAULT_THEME);

  useEffect(() => {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    const next = isThemeId(stored) ? stored : DEFAULT_THEME;
    setThemeState(next);
    applyTheme(next);
  }, []);

  const setTheme = useCallback((next: ThemeId) => {
    setThemeState(next);
    localStorage.setItem(THEME_STORAGE_KEY, next);
    applyTheme(next, true);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
