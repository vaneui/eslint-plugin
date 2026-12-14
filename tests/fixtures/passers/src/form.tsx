// A Field that wraps a component of another file: the Input there takes the Field's size and label.
import { Field } from "@vaneui/ui";
import { EmailInput } from "./email";

export function SignUp() {
  return (
    <Field lg label="Email">
      <EmailInput />
    </Field>
  );
}
