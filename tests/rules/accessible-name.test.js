// accessible-name: IconButton, Spinner, Progress, SegmentedControl and the form fields need a name
// for screen readers.

import path from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "../helpers.js";

const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "fixtures");
const passers = path.join(fixtures, "passers", "src");
const global = path.join(fixtures, "passers-global", "src");

run("accessible-name", "IconButton, Spinner, Progress, ModalCloseButton, Button, Input, Select, Textarea, SegmentedControl, SegmentedControlItem, Field, Label, Row, Stack", {
  valid: [
    '<IconButton aria-label="Close"><X /></IconButton>',
    '<IconButton aria-labelledby="close-label"><X /></IconButton>',
    '<IconButton title="Close"><X /></IconButton>',
    // Visible text names it.
    "<IconButton>Edit</IconButton>",
    "<IconButton><Pencil /> Edit</IconButton>",
    // A spread may bring the label.
    "<IconButton {...props}><X /></IconButton>",
    '<Spinner aria-label="Loading" />',
    '<Spinner aria-labelledby="status" />',
    // Hidden on purpose, next to visible text.
    '<Spinner aria-hidden="true" />',
    "<Spinner aria-hidden />",
    '<Progress value={40} aria-label="Upload" />',
    // A page scroll bar is decoration: the library hides it from screen readers.
    "<Progress scrollProgress />",
    // The library names it "Close".
    "<ModalCloseButton />",
    // A Button has its text.
    "<Button><X /></Button>",
    // Form fields named by a Field, a Label, a <label>, an aria-label or an id a label points at.
    '<Stack><Field label="Email"><Input /></Field></Stack>',
    "<Stack><Label>Email <Input /></Label></Stack>",
    "<Stack><label>Email <Input /></label></Stack>",
    '<Stack><Input aria-label="Search" placeholder="Search" /></Stack>',
    '<Row><Input id="q" placeholder="Search" /></Row>',
    '<Row><Textarea aria-labelledby="notes-label" /></Row>',
    // Inputs the browser names, or never shows.
    '<Row><Input type="submit" value="Send" /></Row>',
    '<Row><Input type="hidden" name="token" /></Row>',
    "<Row><Input type={kind} /></Row>",
    // A spread may bring the name.
    "<Row><Input {...field} /></Row>",
    // The field is all the component renders: the place that uses it may label it.
    'function Search() { return <Input placeholder="Search" />; }',
    // A component of yours around it that takes a label.
    '<Row><FormRow label="Email"><Input /></FormRow></Row>',
    // A Field or Label elsewhere that wraps this file's components, or wraps whatever it is given.
    { code: '<Row><Input placeholder="Email" /></Row>', filename: path.join(passers, "email.tsx") },
    { code: "<Row><Select><option>a</option></Select></Row>", filename: path.join(global, "anywhere.tsx") },
    '<Row><SegmentedControl aria-label="View"><SegmentedControlItem value="a">A</SegmentedControlItem></SegmentedControl></Row>',
    '<Stack><Field label="View"><SegmentedControl><SegmentedControlItem value="a">A</SegmentedControlItem></SegmentedControl></Field></Stack>',
  ],
  invalid: [
    { code: "<IconButton><X /></IconButton>", errors: [{ messageId: "iconButton" }] },
    { code: '<IconButton href="/settings"><Settings /></IconButton>', errors: [{ messageId: "iconButton" }] },
    { code: "<Spinner secondary />", errors: [{ messageId: "spinner" }] },
    { code: '<Spinner aria-hidden="false" />', errors: [{ messageId: "spinner" }] },
    { code: "<Progress value={40} />", errors: [{ messageId: "progress" }] },
    { code: "<Progress indeterminate />", errors: [{ messageId: "progress" }] },
    { code: '<Row><Input placeholder="Search" /><Button>Go</Button></Row>', errors: [{ messageId: "field", data: { name: "Input" } }] },
    { code: '<Row><Input type="email" placeholder="Email" /></Row>', errors: [{ messageId: "field" }] },
    { code: "<Stack><Select><option>a</option></Select></Stack>", errors: [{ messageId: "field", data: { name: "Select" } }] },
    { code: '<Stack><Textarea placeholder="Notes" /></Stack>', errors: [{ messageId: "field", data: { name: "Textarea" } }] },
    // A Field elsewhere in the file that wraps only its own elements does not reach this one.
    { code: '<Stack><Field label="Name"><Input /></Field><Input placeholder="Email" /></Stack>', errors: 1 },
    { code: '<Row><SegmentedControl><SegmentedControlItem value="a">A</SegmentedControlItem></SegmentedControl></Row>', errors: [{ messageId: "segmented" }] },
    // A Field in another file reaches only the files that file imports.
    { code: '<Row><Input placeholder="Search" /></Row>', filename: path.join(passers, "other.tsx"), errors: [{ messageId: "field" }] },
  ],
});
