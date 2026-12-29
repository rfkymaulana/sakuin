"use client";

import { createContext, useContext, useEffect, useSyncExternalStore } from "react";

const ThemeContext = createContext({
  theme: "dark",
  toggleTheme: () => {},
});

function subscribe(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener("sakuin-theme-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("sakuin-theme-change", callback);
  };
}

function getSnapshot() {
  return localStorage.getItem("sakuin_theme") === "light" ? "light" : "dark";
}

function getServerSnapshot() {
  return "dark";
}

export function ThemeProvider({ children }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.classList.toggle("light", theme === "light");
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem("sakuin_theme", next);
    window.dispatchEvent(new Event("sakuin-theme-change"));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
