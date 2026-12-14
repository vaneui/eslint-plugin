// A Label that wraps whatever it is given, so it may wrap any field of the project, and hands
// its size (sm) to it.
import type { ReactNode } from "react";
import { Label } from "@vaneui/ui";

export function LabelRow({ children }: { children: ReactNode }) {
  return <Label row>{children}</Label>;
}
