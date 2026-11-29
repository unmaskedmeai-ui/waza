import React, { createContext, useContext, useState, useEffect } from 'react';

export type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const THEME_KEY = 'waza_theme';
const THEME_USER_SELECTED_KEY = 'waza_theme_user_selected';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      // Only restore a theme that the user explicitly selected in Profile Settings.
      // Older saved values may have come from device preference or the previous toggle.
      const explicitlySelected = localStorage.getItem(THEME_USER_SELECTED_KEY) === 'true';
      const saved = localStorage.getItem(THEME_KEY);
      if (explicitlySelected && (saved === 'light' || saved === 'dark')) return saved;
    } catch (e) {
      // Ignore localStorage errors and use the light default.
    }
    return 'light';
  });

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {
      // Ignore storage errors; the in-memory theme still works.
    }

    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
  }, [theme]);

  const setTheme = (newTheme: Theme) => {
    try {
      localStorage.setItem(THEME_KEY, newTheme);
      localStorage.setItem(THEME_USER_SELECTED_KEY, 'true');
    } catch (e) {
      // Ignore storage errors; the in-memory theme still works.
    }
    setThemeState(newTheme);
  };

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    return {
      theme: 'light',
      toggleTheme: () => {},
      setTheme: () => {},
    };
  }
  return context;
};
