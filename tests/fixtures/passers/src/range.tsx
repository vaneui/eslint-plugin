// A Field whose children are plain elements wraps nothing of another file, so its size reaches
// no field outside it.
import { Field } from "@vaneui/ui";

export function Range() {
  return (
    <Field lg select label="Date range" defaultValue="30">
      <option value="30">Last 30 days</option>
      <option value="90">Last quarter</option>
    </Field>
  );
}
