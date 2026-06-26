import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeProgram, setActiveProgram] = useState(
    JSON.parse(localStorage.getItem('activeProgram') || 'null')
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(t => t === 'light' ? 'dark' : 'light');
  const toggleSidebar = () => setSidebarOpen(o => !o);

  const selectProgram = (program) => {
    setActiveProgram(program);
    localStorage.setItem('activeProgram', JSON.stringify(program));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, sidebarOpen, toggleSidebar, setSidebarOpen, activeProgram, selectProgram }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};

export default ThemeContext;
