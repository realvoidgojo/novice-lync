
import React from "react";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Palette, Sun, Moon, Monitor } from "lucide-react";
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

      <div className="space-y-3">
        <Label>Color Theme</Label>
        <RadioGroup 
          value={currentTheme}
          onValueChange={setTheme}
          className="grid grid-cols-3 gap-3"
        >
          {themes.map((theme) => (
            <div key={theme.id} className="space-y-2">
              <RadioGroupItem
                value={theme.id}
                id={theme.id}
                className="peer sr-only"
              />
              <Label
                htmlFor={theme.id}
                className="flex flex-col items-center justify-between rounded-md border-2 border-muted p-4 hover:bg-muted hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
              >
                <div 
                  className="w-full h-8 rounded-md mb-2"
                  style={{
                    background: `linear-gradient(to right, ${theme.primaryColor}, ${theme.secondaryColor}, ${theme.accentColor})`
                  }}
                />
                <span>{theme.name}</span>
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>
    </div>
  );
};

export default ThemeSelector;
