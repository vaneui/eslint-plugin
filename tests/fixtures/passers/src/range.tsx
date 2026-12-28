// A Field around plain elements reaches no field of another file.
import { Field } from "@vaneui/ui";

export function Range() {
  return (
    <Field lg select label="Date range" defaultValue="30">
      <option value="30">Last 30 days</option>
      <option value="90">Last quarter</option>
    </Field>
  );
}
