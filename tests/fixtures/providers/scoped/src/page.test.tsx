import { ThemeProvider } from "@vaneui/ui";
import { Page } from "./page";

// A test renders the page on its own: this provider never wraps it in the app.
export const tree = (
  <ThemeProvider themeDefaults={{ badge: { success: true } }}>
    <Page />
  </ThemeProvider>
);
