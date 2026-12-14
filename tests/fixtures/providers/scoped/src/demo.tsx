import { Text, ThemeProvider } from "@vaneui/ui";
import { Page } from "./page";

const copy = { title: "Page at md" };

// Wraps only elements written here, and the components they render: page.tsx among them.
export function Demo() {
  return (
    <ThemeProvider themeDefaults={{ button: { main: { md: true } } }}>
      <Text>{copy.title}</Text>
      <Page />
    </ThemeProvider>
  );
}
