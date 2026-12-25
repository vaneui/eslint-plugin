// The props @vaneui/ui renamed (`tag` to `as`, `startSection` to `prefix`, `desktopHide` to
// `laptopHide`...): with a release that has the new names, a rule reads either name and suggests the
// new one. With an older release it knows the old names only.

import { filename, renamedFilename, run } from "../helpers.js";

const NESTED = { messageId: "nested", data: { name: "Button", host: "Card", as: "as" } };

run(
  "no-clickable-card",
  "Card",
  {
    valid: [
      '<Card as="button" type="button" onClick={open}>x</Card>',
      '<Card as="label" onClick={pick}>x</Card>',
      "<Card as={Link} onClick={track}>x</Card>",
      '<Card tag="button" type="button" onClick={open}>x</Card>',
      '<Card as={undefined} tag="button" onClick={open}>x</Card>',
      '<Card as="button" tag="article" onClick={open}>x</Card>',
    ],
    invalid: [
      { code: '<Card as="article" onClick={open}>x</Card>', errors: [{ messageId: "clickable", data: { as: "as" } }] },
      { code: '<Card as="article" tag="button" onClick={open}>x</Card>', errors: [{ messageId: "clickable" }] },
      { code: "<Card onClick={open}>x</Card>", errors: [{ messageId: "clickable", data: { as: "as" } }] },
    ],
  },
  renamedFilename,
);

run(
  "no-clickable-card",
  "Card",
  {
    valid: ['<Card tag="button" onClick={open}>x</Card>'],
    // This release does not read `as`, so the card stays a div.
    invalid: [{ code: '<Card as="button" onClick={open}>x</Card>', errors: [{ messageId: "clickable", data: { as: "tag" } }] }],
  },
  filename,
);

run(
  "button-type",
  "Button, Card",
  {
    valid: ['<form><Button as="a">Docs</Button></form>', '<form><Button tag="a">Docs</Button></form>', '<Card as="section" tag="form"><Button>Cancel</Button></Card>'],
    invalid: [
      { code: '<Card as="form"><Button>Cancel</Button></Card>', errors: [{ messageId: "noType" }] },
      { code: '<Card tag="form"><Button>Cancel</Button></Card>', errors: [{ messageId: "noType" }] },
    ],
  },
  renamedFilename,
);

run(
  "no-nested-interactive",
  "Button, Card, Link, Stack",
  {
    valid: [
      '<Button href="/docs" as={NextLink}>Docs</Button>',
      '<Card href="/x"><Button as="span">Open</Button></Card>',
      '<Card href="/x"><Button tag="span">Open</Button></Card>',
      '<Button as="div"><Link href="/x">x</Link></Button>',
      // An element computed at runtime: the rule cannot tell.
      '<Card href="/x"><Button as={element}>Open</Button></Card>',
    ],
    invalid: [
      { code: '<Card href="/x"><Button as="a" href="/y">y</Button></Card>', errors: [NESTED] },
      { code: '<Card href="/x"><Button as={NextLink} href="/y">y</Button></Card>', errors: [NESTED] },
      { code: '<Card as="button" onClick={open}><Button>x</Button></Card>', errors: [NESTED] },
      { code: '<Card href="/x"><Button as="a" tag="span">y</Button></Card>', errors: [NESTED] },
    ],
  },
  renamedFilename,
);

run(
  "prefer-layout-component",
  "Text",
  {
    valid: [],
    invalid: [
      { code: '<ul className="flex gap-2" />', errors: [{ messageId: "flex", data: { tag: "ul", classes: "flex gap-2", use: '<Row as="ul">' } }] },
      { code: '<section className="grid grid-cols-2" />', errors: [{ messageId: "grid", data: { tag: "section", classes: "grid grid-cols-2", grid: "Grid2", tagProp: ' as="section"' } }] },
    ],
  },
  renamedFilename,
);

run(
  "field-has-control",
  "Field",
  {
    valid: ['<Field label="Plan" radioGroup options={plans} />', '<Field label="Plan" radiogroup options={plans} />'],
    invalid: [{ code: '<Field label="Plan" />', errors: [{ messageId: "noControl", data: { radioGroup: "radioGroup" } }] }],
  },
  renamedFilename,
);

run(
  "stacked-row-stretch",
  "Card, Row",
  {
    valid: [
      "<Row laptopStack itemsStretch><Card>a</Card></Row>",
      "<Row laptopStack><Card laptopWFull>a</Card></Row>",
      "<Row laptopStack><Card desktopWFull>a</Card></Row>",
      "<Row desktopStack><Card laptopWFull>a</Card></Row>",
      "<Row mobileStack><Card laptopWFull>a</Card></Row>",
    ],
    invalid: [
      { code: "<Row laptopStack><Card>a</Card></Row>", errors: [{ messageId: "shrinks", data: { stack: "laptopStack", child: "Card", wfull: "laptopWFull" } }] },
      { code: "<Row laptopStack><Card tabletWFull>a</Card></Row>", errors: [{ messageId: "shrinks" }] },
      { code: "<Row desktopStack><Card>a</Card></Row>", errors: [{ messageId: "shrinks", data: { stack: "desktopStack", child: "Card", wfull: "laptopWFull" } }] },
    ],
  },
  renamedFilename,
);

run(
  "prefer-prop",
  "Input, Row, Select",
  {
    valid: [
      // The class goes to the wrapper of a field with a section, the prop to the field inside.
      '<Input suffix="kg" className="min-w-0" />',
      '<Input prefix="https://" className="min-w-0" />',
    ],
    invalid: [
      { code: '<Row className="max-desktop:hidden">x</Row>', output: "<Row laptopHide>x</Row>", errors: [{ messageId: "useProp", data: { cls: "max-desktop:hidden", prop: "laptopHide", name: "Row" } }] },
      { code: '<Row className="flex-nowrap">x</Row>', output: "<Row flexNowrap>x</Row>", errors: [{ messageId: "useProp" }] },
      // Under its old name the prop is already there.
      { code: '<Row desktopHide className="max-desktop:hidden">x</Row>', output: "<Row desktopHide>x</Row>", errors: [{ messageId: "alreadySet", data: { cls: "max-desktop:hidden", prop: "desktopHide", name: "Row" } }] },
      { code: '<Row desktopHide={narrow} className="max-desktop:hidden">x</Row>', output: null, errors: [{ messageId: "useProp" }] },
      { code: '<Select className="max-desktop:hidden" />', output: "<Select laptopHide />", errors: [{ messageId: "useProp" }] },
      { code: '<Input prefix="https://" className="w-fit" />', output: '<Input prefix="https://" wFit />', errors: [{ messageId: "useProp" }] },
    ],
  },
  renamedFilename,
);

run(
  "no-conflicting-props",
  "Row",
  {
    valid: ["<Row laptopHide tabletShow>x</Row>"],
    invalid: [
      { code: "<Row desktopHide laptopHide>x</Row>", errors: [{ messageId: "conflict", data: { name: "Row", list: "desktopHide laptopHide", winner: "laptopHide", label: "hide breakpoint" } }] },
      { code: "<Row flexWrap flexNowrap>x</Row>", errors: [{ messageId: "conflict" }] },
    ],
  },
  renamedFilename,
);

/** @param {string} defaults @param {string} props @param {string} [more] */
const inProvider = (defaults, props, more = "") => `<ThemeProvider themeDefaults={{ row: { ${defaults} } }}${more}><Row ${props}>x</Row></ThemeProvider>`;
const REPEAT = [{ messageId: "isDefault" }];

run(
  "no-default-prop",
  "Row, ThemeProvider",
  {
    valid: [
      "<Row laptopStack>x</Row>",
      // The new name wins over the old one, as in the library.
      inProvider("desktopStack: true, laptopStack: false", "laptopStack"),
      inProvider("laptopStack: true, desktopStack: false", "tabletStack"),
      `<ThemeProvider themeDefaults={{ row: { laptopStack: true } }}>${inProvider("desktopStack: false", "laptopStack")}</ThemeProvider>`,
      inProvider("desktopStack: on", "laptopStack"),
      { code: "<Row laptopStack>x</Row>", settings: { vaneui: { themeDefaults: { row: { desktopStack: true, laptopStack: false } } } } },
    ],
    invalid: [
      { code: inProvider("laptopStack: true", "laptopStack"), output: "<ThemeProvider themeDefaults={{ row: { laptopStack: true } }}><Row>x</Row></ThemeProvider>", errors: REPEAT },
      { code: inProvider("desktopStack: true", "laptopStack"), output: "<ThemeProvider themeDefaults={{ row: { desktopStack: true } }}><Row>x</Row></ThemeProvider>", errors: REPEAT },
      { code: inProvider("laptopStack: true", "desktopStack"), output: "<ThemeProvider themeDefaults={{ row: { laptopStack: true } }}><Row>x</Row></ThemeProvider>", errors: REPEAT },
      { code: inProvider("laptopStack: true, desktopStack: false", "laptopStack"), output: "<ThemeProvider themeDefaults={{ row: { laptopStack: true, desktopStack: false } }}><Row>x</Row></ThemeProvider>", errors: REPEAT },
      { code: "<Row laptopStack>x</Row>", output: "<Row>x</Row>", settings: { vaneui: { themeDefaults: { row: { desktopStack: true } } } }, errors: REPEAT },
    ],
  },
  renamedFilename,
);
