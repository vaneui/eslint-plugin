// no-double-padding: a padded Stack inside a surface that already pads its content.

import { run } from "../helpers.js";

run("no-double-padding", "Card, CardHeader, CardBody, Stack, Col, Row, ModalBody, Section, Container", {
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
    // A filled or bordered box in between: the Stack is that box's padding.
    "<Stack><Col filled secondary><Stack>x</Stack></Col></Stack>",
    "<Card><Row border><Stack>x</Stack></Row></Card>",
    "<Card><Col borderT><Stack>x</Stack></Col></Card>",
    "<Card><Col filled={active}><Stack>x</Stack></Col></Card>",
    // An appearance on a layout box paints a tinted surface (outline is the default variant),
    // and the Stack inside pads that surface.
    "<Stack><Container warning><Stack lg>x</Stack></Container></Stack>",
    "<Card><Col secondary><Stack>x</Stack></Col></Card>",
    "<Card><Row success outline><Stack>x</Stack></Row></Card>",
    "<Card><Col info={warn}><Stack>x</Stack></Col></Card>",
    "<Card><Col secondary ghost={flat}><Stack>x</Stack></Col></Card>",
    // ...or a box drawn with classes.
    '<Stack><Col className="rounded-md border"><Stack>x</Stack></Col></Stack>',
    '<Card><Row className="bg-white shadow-sm"><Stack>x</Stack></Row></Card>',
    // A Stack that is a box itself pads its own surface.
    '<Card><Stack filled primary className="w-10 h-10">x</Stack></Card>',
    "<Card><Stack borderB>x</Stack></Card>",
    "<Card><Stack secondary>x</Stack></Card>",
    '<Stack><Stack className="border border-gray-200 rounded-md">x</Stack></Stack>',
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
    // A box that is not filled after all.
    { code: "<Card><Col filled={false}><Stack>x</Stack></Col></Card>", errors: 1 },
    // An appearance that paints no surface: ghost and transparent drop the background.
    { code: "<Card><Col secondary ghost><Stack>x</Stack></Col></Card>", errors: 1 },
    { code: "<Card><Container warning transparent><Stack>x</Stack></Container></Card>", errors: 1 },
    { code: "<Card><Col secondary={false}><Stack>x</Stack></Col></Card>", errors: 1 },
    { code: "<Card><Stack warning ghost>x</Stack></Card>", errors: 1 },
    // inheritAppearance takes the color of the parent and paints nothing new.
    { code: "<Card><Col inheritAppearance><Stack>x</Stack></Col></Card>", errors: 1 },
    // Classes that draw no box: a border color without a width, a transparent background.
    { code: '<Card><Stack className="border-gray-200 bg-transparent">x</Stack></Card>', errors: 1 },
  ],
});
