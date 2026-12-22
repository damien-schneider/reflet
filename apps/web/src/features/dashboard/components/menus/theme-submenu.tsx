import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { CircleHalf } from "@phosphor-icons/react";
import {
  themeIcons,
  themeLabels,
  themes as themeOptions,
} from "@/components/ui/theme-options";
import { useThemeToggle } from "@/components/ui/theme-toggle";

export function ThemeSubmenu() {
  const { currentTheme, label, setTheme } = useThemeToggle();

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <CircleHalf aria-hidden="true" />
        <span className="flex-1">Theme</span>
        <DropdownMenuShortcut>{label}</DropdownMenuShortcut>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <DropdownMenuRadioGroup
          onValueChange={(value) => setTheme(String(value))}
          value={currentTheme}
        >
          {themeOptions.map((theme) => {
            const Icon = themeIcons[theme];
            return (
              <DropdownMenuRadioItem key={theme} value={theme}>
                <Icon aria-hidden="true" />
                {themeLabels[theme]}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}
