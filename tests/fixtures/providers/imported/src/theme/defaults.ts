import type { ThemeDefaults } from "@vaneui/ui";

const shared = { card: { main: { shadow: true } } } satisfies ThemeDefaults;

export const appDefaults: ThemeDefaults = {
  ...shared,
  button: { main: { filled: true } },
};
