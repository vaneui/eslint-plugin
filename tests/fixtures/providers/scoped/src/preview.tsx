import { useState } from "react";
import { Badge, ThemeProvider } from "@vaneui/ui";

const presets = [{ badge: { success: true } }, { badge: { danger: true } }];

// A value the rules cannot read, but it wraps only this Badge.
export function Preview() {
  const [i] = useState(0);
  return (
    <ThemeProvider themeDefaults={presets[i]}>
      <Badge>Preview</Badge>
    </ThemeProvider>
  );
}
