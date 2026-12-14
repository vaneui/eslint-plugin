import type { ReactNode } from "react";
import { ThemeProvider, type ThemeProps } from "@vaneui/ui";

const keep = (theme: ThemeProps) => {
  return theme;
};

// Around everything, but its themeOverride changes nothing.
export function Root({ children }: { children: ReactNode }) {
  return <ThemeProvider themeOverride={keep}>{children}</ThemeProvider>;
}
