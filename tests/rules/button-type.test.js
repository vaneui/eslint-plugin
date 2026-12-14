// button-type: a Button in a form without a type submits the form.

import { run } from "../helpers.js";

run("button-type", "Button, IconButton, Card, Row, Field, Input", {
  valid: [
    '<form><Button type="submit">Save</Button></form>',
    '<form><Button type="button">Cancel</Button></form>',
    "<form><Button type={kind}>Go</Button></form>",
    // Outside a form any button is fine.
    "<Button>Save</Button>",
    "<Card><Button>Save</Button></Card>",
    // Links are not submit buttons.
    '<form><Button href="/docs">Docs</Button></form>',
    '<form><Button tag="a">Docs</Button></form>',
    // A spread may bring the type.
    "<form><Button {...props}>Save</Button></form>",
  ],
  invalid: [
    { code: "<form><Button>Cancel</Button></form>", errors: [{ messageId: "noType", data: { name: "Button" } }] },
    { code: '<form><IconButton aria-label="Remove"><X /></IconButton></form>', errors: [{ messageId: "noType", data: { name: "IconButton" } }] },
    // A VaneUI component rendered as the form.
    { code: '<Card tag="form"><Button>Cancel</Button></Card>', errors: [{ messageId: "noType" }] },
    // Deeper in the form, in .map() and conditionals.
    { code: '<form><Field label="Email"><Input /></Field><Row><Button>Cancel</Button><Button type="submit">Save</Button></Row></form>', errors: 1 },
    { code: "<form>{rows.map((r) => <Button key={r}>Remove</Button>)}</form>", errors: 1 },
  ],
});
