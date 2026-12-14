import type { ReactNode } from "react";
import { ThemeProvider, type ThemeProps } from "@vaneui/ui";

// A themeOverride function can change any default, so the rules cannot know them.
const tweak = (theme: ThemeProps) => {
  theme.badge.defaults = { ...theme.badge.defaults, success: true };
  return theme;
};

export function Providers({ children }: { children: ReactNode }) {
  return <ThemeProvider themeOverride={tweak}>{children}</ThemeProvider>;
}
