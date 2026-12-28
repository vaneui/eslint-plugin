import { useState } from "react";
import { Badge, ThemeProvider } from "@vaneui/ui";

const presets = [{ badge: { success: true } }, { badge: { danger: true } }];

// The rules cannot read this value, but it wraps only this Badge.
export function Preview() {
  const [i] = useState(0);
  return (
    <ThemeProvider themeDefaults={presets[i]}>
      <figure>
        <Badge>Preview</Badge>
      </figure>
    </ThemeProvider>
  );
}
