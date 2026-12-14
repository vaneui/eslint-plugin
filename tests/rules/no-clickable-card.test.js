// no-clickable-card: a Card with onClick that the keyboard cannot reach.

import { run } from "../helpers.js";

run("no-clickable-card", "Card, Button", {
  valid: [
    "<Card>x</Card>",
    // A link, with onClick for tracking.
    '<Card href="/x" onClick={track}>x</Card>',
    // Rendered as a button, a label or a summary.
    '<Card tag="button" type="button" onClick={open}>x</Card>',
    '<Card tag="label" onClick={pick}>x</Card>',
    // Another component decides what renders.
    "<Card tag={Link} onClick={track}>x</Card>",
    // Made focusable and given a role by hand.
    '<Card role="button" tabIndex={0} onClick={open} onKeyDown={key}>x</Card>',
    // The action is a Button inside.
    "<Card><Button onClick={open}>Open</Button></Card>",
  ],
  invalid: [
    { code: "<Card onClick={open}>x</Card>", errors: [{ messageId: "clickable" }] },
    { code: '<Card tag="article" onClick={open}>x</Card>', errors: [{ messageId: "clickable" }] },
    // A role without tabIndex still cannot be reached with Tab.
    { code: '<Card role="button" onClick={open}>x</Card>', errors: [{ messageId: "clickable" }] },
  ],
});
