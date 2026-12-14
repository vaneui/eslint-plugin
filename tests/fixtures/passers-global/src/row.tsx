// A Label that wraps whatever it is given, so it may wrap any field of the project, and hands
// its size (sm) to it.
import type { ReactNode } from "react";
import { Field, Label } from "@vaneui/ui";

export function LabelRow({ children }: { children: ReactNode }) {
  return <Label row>{children}</Label>;
}

// A Label that renders a prop it is given, with its size set: it hands down sm as well.
export function FieldLabel({ id, label }: { id: string; label: ReactNode }) {
  return (
    <Label htmlFor={id} sm>
      {label}
    </Label>
  );
}

// A Field around whatever it is given: it hands down its size (sm) too.
export function FieldShell({ label, children }: { label: string; children: ReactNode }) {
  return <Field label={label}>{children}</Field>;
}
