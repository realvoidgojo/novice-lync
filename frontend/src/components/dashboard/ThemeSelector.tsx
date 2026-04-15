
import React from "react";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Sun, Moon, Monitor } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

const ThemeSelector = () => {
  const { colorMode, currentTheme, setTheme, setColorMode, themes } = useTheme();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label>Color Mode</Label>
        <ToggleGroup 
          type="single" 
          value={colorMode}
          onValueChange={(value) => {
            if (value) setColorMode(value as "light" | "dark" | "system");
          }}
          className="justify-start"
        >
          <ToggleGroupItem value="light" aria-label="Light mode" className="flex gap-2 items-center">
            <Sun className="h-4 w-4" />
            <span>Light</span>
          </ToggleGroupItem>
          <ToggleGroupItem value="dark" aria-label="Dark mode" className="flex gap-2 items-center">
            <Moon className="h-4 w-4" />
            <span>Dark</span>
          </ToggleGroupItem>
          <ToggleGroupItem value="system" aria-label="System preference" className="flex gap-2 items-center">
            <Monitor className="h-4 w-4" />
            <span>System</span>
          </ToggleGroupItem>
        </ToggleGroup>
      </div>


    </div>
  );
};

export default ThemeSelector;
