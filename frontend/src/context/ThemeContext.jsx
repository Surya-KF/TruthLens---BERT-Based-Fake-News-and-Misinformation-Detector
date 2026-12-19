import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    // Check local storage first
    const savedTheme = localStorage.getItem('truthlens_theme');
    if (savedTheme) {
      return savedTheme;
    }
    // Default to crisp newsprint light mode for universal readability
    return 'light';
  });

  const [largeText, setLargeText] = useState(() => {
    return localStorage.getItem('truthlens_large_text') === 'true';
  });

  const [calmMode, setCalmMode] = useState(() => {
    return localStorage.getItem('truthlens_calm_mode') === 'true';
  });

  useEffect(() => {
    // Update document class when theme changes
    if (theme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
    // Save to local storage
    localStorage.setItem('truthlens_theme', theme);
  }, [theme]);

  useEffect(() => {
    if (largeText) {
      document.documentElement.classList.add('large-text');
    } else {
      document.documentElement.classList.remove('large-text');
    }
    localStorage.setItem('truthlens_large_text', String(largeText));
  }, [largeText]);

  useEffect(() => {
    if (calmMode) {
      document.documentElement.classList.add('calm-mode');
    } else {
      document.documentElement.classList.remove('calm-mode');
    }
    localStorage.setItem('truthlens_calm_mode', String(calmMode));
  }, [calmMode]);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  const toggleLargeText = () => setLargeText(prev => !prev);
  const toggleCalmMode = () => setCalmMode(prev => !prev);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, largeText, toggleLargeText, calmMode, toggleCalmMode }}>
      {children}
    </ThemeContext.Provider>
  );
};
