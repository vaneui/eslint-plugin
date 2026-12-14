import type { ReactNode } from "react";
import { ThemeProvider } from "@vaneui/ui";

// The app's root provider: every Button is md, every Badge is success.
export function Layout({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider themeDefaults={{ button: { main: { md: true } }, badge: { success: true } }}>
      {children}
    </ThemeProvider>
  );
}
