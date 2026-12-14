// accessible-name: IconButton, Spinner and Progress need a name for screen readers.

import { run } from "../helpers.js";

run("accessible-name", "IconButton, Spinner, Progress, ModalCloseButton, Button", {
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
  ],
  invalid: [
    { code: "<IconButton><X /></IconButton>", errors: [{ messageId: "iconButton" }] },
    { code: '<IconButton href="/settings"><Settings /></IconButton>', errors: [{ messageId: "iconButton" }] },
    { code: "<Spinner secondary />", errors: [{ messageId: "spinner" }] },
    { code: '<Spinner aria-hidden="false" />', errors: [{ messageId: "spinner" }] },
    { code: "<Progress value={40} />", errors: [{ messageId: "progress" }] },
    { code: "<Progress indeterminate />", errors: [{ messageId: "progress" }] },
  ],
});
