
import React, { createContext, useContext, useState, useEffect } from "react";
import { toast } from "sonner";

// Define theme types
export interface ThemeOption {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

export interface ThemeContextType {
  currentTheme: string;
  colorMode: "light" | "dark" | "system";
  setTheme: (themeId: string) => void;
  setColorMode: (mode: "light" | "dark" | "system") => void;
  themes: ThemeOption[];
}

const defaultThemes: ThemeOption[] = [
  {
    id: "default",
    name: "Default",
    primaryColor: "hsla(var(--primary))",
    secondaryColor: "hsla(var(--secondary))",
    accentColor: "hsla(var(--accent))",
  },
  {
    id: "emerald",
    name: "Emerald",
    primaryColor: "#10b981",
    secondaryColor: "#047857",
    accentColor: "#34d399",
  },
  {
    id: "amber",
    name: "Amber",
    primaryColor: "#f59e0b",
    secondaryColor: "#b45309",
    accentColor: "#fbbf24",
  },
  {
    id: "rose",
    name: "Rose",
    primaryColor: "#f43f5e",
    secondaryColor: "#be123c",
    accentColor: "#fb7185",
  },
  {
    id: "indigo",
    name: "Indigo",
    primaryColor: "#6366f1",
    secondaryColor: "#4338ca",
    accentColor: "#818cf8",
  },
  {
    id: "teal",
    name: "Teal",
    primaryColor: "#14b8a6",
    secondaryColor: "#0f766e",
    accentColor: "#2dd4bf",
  },
];

// Create the theme context
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  // Initialize theme from localStorage if available
  const [currentTheme, setCurrentTheme] = useState<string>(
    localStorage.getItem("theme") || "default"
  );
  
  const [colorMode, setColorMode] = useState<"light" | "dark" | "system">(
    (localStorage.getItem("colorMode") as "light" | "dark" | "system") || "system"
  );

  // Set the theme CSS variables
  const applyTheme = (themeId: string) => {
    const theme = defaultThemes.find((t) => t.id === themeId);
    
    if (!theme) return;
    
    // Apply the theme by setting CSS variables
    document.documentElement.style.setProperty("--primary-color", theme.primaryColor);
    document.documentElement.style.setProperty("--secondary-color", theme.secondaryColor);
    document.documentElement.style.setProperty("--accent-color", theme.accentColor);
    
    // Set HSL variable values from the colors 
    // Remove all existing theme-* classes
    Array.from(document.documentElement.classList).forEach(className => {
      if (className.startsWith('theme-')) {
        document.documentElement.classList.remove(className);
      }
    });

    // For simplicity, this function handles the default theme differently
    if (themeId === "default") {
      document.documentElement.style.removeProperty("--primary");
      document.documentElement.style.removeProperty("--secondary");
      document.documentElement.style.removeProperty("--accent");
    } else {
      // Update the HSL variables (in a real app, we would convert RGB to HSL)
      document.documentElement.classList.add(`theme-${themeId}`);
    }
    
    // Save theme preference to localStorage
    localStorage.setItem("theme", themeId);
  };

  const applyColorMode = (mode: "light" | "dark" | "system") => {
    // Remove existing color mode classes
    document.documentElement.classList.remove("light", "dark");
    
    // Apply the appropriate class based on the mode
    if (mode === "system") {
      // Check system preference
      const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      document.documentElement.classList.add(systemPrefersDark ? "dark" : "light");
    } else {
      document.documentElement.classList.add(mode);
    }
    
    // Save color mode preference to localStorage
    localStorage.setItem("colorMode", mode);
  };

  // Apply theme and color mode on initial load and when they change
  useEffect(() => {
    applyTheme(currentTheme);
  }, [currentTheme]);
  
  useEffect(() => {
    applyColorMode(colorMode);
    
    // Set up listener for system preference changes if using system setting
    if (colorMode === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const handleChange = () => {
        applyColorMode("system");
      };
      
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }
  }, [colorMode]);

  // Theme changing handlers
  const setTheme = (themeId: string) => {
    setCurrentTheme(themeId);
    const theme = defaultThemes.find(t => t.id === themeId);
    toast.success(`${theme?.name} theme applied`);
  };
  
  const setColorModeHandler = (mode: "light" | "dark" | "system") => {
    setColorMode(mode);
    toast.success(`${mode.charAt(0).toUpperCase() + mode.slice(1)} mode applied`);
  };

  return (
    <ThemeContext.Provider
      value={{
        currentTheme,
        colorMode,
        setTheme,
        setColorMode: setColorModeHandler,
        themes: defaultThemes,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

// Hook to use the theme context
export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
