// field-has-control: a Field with nothing to type into or pick.

import { run } from "../helpers.js";

run("field-has-control", "Field, Input, Select", {
  valid: [
    '<Field label="Email" type="email" />',
    '<Field label="Name" textInput />',
    '<Field label="Bio" textarea />',
    '<Field label="Country" select><option>Cyprus</option></Field>',
    '<Field label="Terms" checkbox />',
    '<Field label="Alerts" switch />',
    '<Field label="Plan" radiogroup />',
    // The control as a child, from a variable, or through children.
    '<Field label="Email"><Input /></Field>',
    '<Field label="Start">{dateInput}</Field>',
    '<Field label="Start" children={<Input />} />',
    // A spread may bring the control.
    "<Field {...props} />",
  ],
  invalid: [
    { code: '<Field label="Email" />', errors: [{ messageId: "noControl" }] },
    { code: '<Field label="Email" description="We never share it." error={err} />', errors: [{ messageId: "noControl" }] },
    { code: '<Field label="Email"></Field>', errors: [{ messageId: "noControl" }] },
  ],
});
