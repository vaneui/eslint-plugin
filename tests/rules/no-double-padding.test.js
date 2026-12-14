// no-double-padding: a padded Stack inside a surface that already pads its content.

import { run } from "../helpers.js";

run("no-double-padding", "Card, CardHeader, CardBody, Stack, Col, Row, ModalBody, Section", {
  valid: [
    "<Card><Col>x</Col></Card>",
    "<Stack>x</Stack>",
    // One of the two has no padding.
    "<Card noPadding><Stack>x</Stack></Card>",
    "<Card><Stack noPadding>x</Stack></Card>",
    // A Card built from parts leaves the padding to them.
    "<Card><CardBody><Col>x</Col></CardBody><Stack>y</Stack></Card>",
    // Only the nearest padded surface counts: here a Card without padding.
    "<Card><Col><Card noPadding><Stack>x</Stack></Card></Col></Card>",
    // Not a padded surface.
    "<Row><Stack>x</Stack></Row>",
    // A plain element named like a surface.
    "<card><Stack>x</Stack></card>",
  ],
  invalid: [
    { code: "<Card><Stack>x</Stack></Card>", errors: [{ messageId: "double", data: { surface: "Card" } }] },
    // Through layout wrappers without padding.
    { code: "<Card><Col><Row><Stack>x</Stack></Row></Col></Card>", errors: [{ messageId: "double", data: { surface: "Card" } }] },
    { code: "<Stack><Stack>x</Stack></Stack>", errors: [{ messageId: "double", data: { surface: "Stack" } }] },
    { code: "<CardBody><Stack>x</Stack></CardBody>", errors: [{ messageId: "double", data: { surface: "CardBody" } }] },
    // Inside .map() and conditionals.
    { code: "<ModalBody>{items.map((i) => <Stack key={i}>x</Stack>)}</ModalBody>", errors: [{ messageId: "double", data: { surface: "ModalBody" } }] },
    { code: "<Card>{open && <Stack>x</Stack>}</Card>", errors: 1 },
  ],
});
