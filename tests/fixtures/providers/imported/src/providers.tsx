import type { ReactNode } from "react";
import { ThemeProvider as VaneTheme } from "@vaneui/ui";
import { defaults } from "@/theme";

export function Providers({ children }: { children: ReactNode }) {
  return <VaneTheme themeDefaults={defaults}>{children}</VaneTheme>;
}
