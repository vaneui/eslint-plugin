// Every message a rule can show, exactly as users read it. Each one says what is wrong, why it
// matters and what to write instead. A new messageId fails the coverage test until it is here.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Linter } from "eslint";
import tsParser from "@typescript-eslint/parser";
import plugin from "../src/index.js";
import { filename, renamedFilename } from "./helpers.js";

/** @type {[rule: string, messageId: string, code: string, message: string][]} */
const CATALOG = [
  ["prefer-prop", "useProp", '<Card className="min-w-0">x</Card>', 'Replace the "min-w-0" class with the minW0 prop: <Card minW0>.'],
  ["prefer-prop", "isDefault", '<Row className="items-center">x</Row>', 'Remove the "items-center" class: <Row> already does this by default (itemsCenter).'],
  ["prefer-prop", "alreadySet", '<Text breakWords className="break-words">x</Text>', 'Remove the "break-words" class: the breakWords prop on this <Text> already does the same.'],
  ["prefer-prop", "builtIn", '<Container className="mx-auto">x</Container>', 'Remove the "mx-auto" class: <Container> always adds it, so it changes nothing.'],
  ["no-default-prop", "isDefault", "<Button sm>x</Button>", "Remove the sm prop: it is already the default for <Button>, so it changes nothing."],
  ["no-default-prop", "fromParent", '<Field lg label="Email"><Input lg /></Field>', "Remove the lg prop: <Input> already takes lg from the <Field> around it, so it changes nothing."],
  [
    "no-conflicting-props",
    "conflict",
    "<Button danger primary>x</Button>",
    "<Button danger primary>: only primary applies. A component takes one appearance (color), so the others are ignored whatever their order. Keep only the one you want.",
  ],
  [
    "no-conflicting-props",
    "paddingXY",
    "<Row paddingX paddingY>x</Row>",
    "<Row paddingX paddingY>: only paddingX applies, so there is no padding at the top and bottom. Use padding to pad all four sides.",
  ],
  ["no-conflicting-props", "reset", "<Card noBorder borderT>x</Card>", "<Card noBorder borderT>: noBorder removes the border on every side, so borderT has no effect. Keep one or the other."],
  [
    "no-theme-classes",
    "color",
    '<Button className="bg-red-500">x</Button>',
    'The "bg-red-500" class sets a color by hand, so <Button> ignores the theme and dark mode. Use an appearance prop (accent, success, danger, warning, info...) with filled, outline or ghost, e.g. <Button danger filled>.',
  ],
  [
    "no-theme-classes",
    "fontSize",
    '<Text className="text-lg">x</Text>',
    'The "text-lg" class sets the font size by hand, so the padding, gap and corners of <Text> no longer match the text. Use a size prop instead (xs, sm, md, lg or xl), e.g. <Text lg>.',
  ],
  ["no-theme-classes", "gap", '<Col className="gap-6">x</Col>', 'The "gap-6" class sets the gap by hand, so it no longer follows the size of <Col>. Use a size prop, gapXs to gapXl for a fixed gap, or noGap.'],
  [
    "no-theme-classes",
    "padding",
    '<Card className="p-6">x</Card>',
    'The "p-6" class sets the padding by hand, so it no longer follows the size of <Card>. Use a size prop, paddingX or paddingY for one direction, or noPadding.',
  ],
  [
    "no-theme-classes",
    "addPadding",
    '<Col className="p-6">x</Col>',
    'The "p-6" class pads <Col> by hand, so the padding does not follow its size. Use the padding prop, which grows from xs to xl, or paddingX or paddingY for one direction: <Col padding>.',
  ],
  [
    "no-theme-classes",
    "radius",
    '<Button className="rounded-md">x</Button>',
    'The "rounded-md" class sets the corners of <Button> by hand, so they no longer follow its size or the theme. Use a shape prop instead: rounded, pill or sharp, or none for the default.',
  ],
  [
    "no-theme-classes",
    "border",
    '<Stack className="border-t">x</Stack>',
    'The "border-t" class draws a border by hand, so its color comes from other classes, not from the appearance of <Stack>. Use the borderT prop instead: <Stack borderT>.',
  ],
  [
    "no-theme-classes",
    "themeColor",
    '<Text className="text-(--color-text-tertiary)">x</Text>',
    'The "text-(--color-text-tertiary)" class sets one theme color by hand, so the other colors of <Text> (text, border, hover) do not follow it. Use the appearance prop instead: <Text tertiary>.',
  ],
  [
    "no-theme-classes",
    "noPadding",
    '<Button className="p-0">x</Button>',
    'The "p-0" class removes the padding of <Button> by hand, and the theme can no longer bring it back. Use the noPadding prop instead: <Button noPadding>.',
  ],
  [
    "no-theme-classes",
    "noGap",
    '<Row className="gap-0">x</Row>',
    'The "gap-0" class removes the gap of <Row> by hand, and the theme can no longer bring it back. Use the noGap prop instead: <Row noGap>.',
  ],
  [
    "prefer-layout-component",
    "flex",
    '<nav className="flex flex-col gap-2" />',
    'This <nav> builds a flex layout with classes ("flex flex-col gap-2"). Use <Col tag="nav"> (or <Stack tag="nav">, which adds padding) instead and set the gap and alignment with props.',
  ],
  [
    "prefer-layout-component",
    "grid",
    '<div className="grid grid-cols-3" />',
    'This <div> builds a grid with classes ("grid grid-cols-3"). Use <Grid3> instead: it sets the columns and turns into one column on phones.',
  ],
  [
    "no-double-padding",
    "double",
    "<Card><Stack>x</Stack></Card>",
    "This <Stack> adds its own padding inside a <Card> that is already padded, so the content is indented twice and gets narrow on phones. Use <Col>: the same layout without padding.",
  ],
  [
    "stacked-row-stretch",
    "shrinks",
    "<Row mobileStack><Card>a</Card></Row>",
    "When this <Row mobileStack> turns into a column, its <Card> children shrink to the width of their content and sit in the middle. Add itemsStretch to the Row so they fill the width, or mobileWFull to each child.",
  ],
  [
    "field-has-control",
    "noControl",
    '<Field label="Email" />',
    'This <Field> has no input, so only its label shows. Give it a type (type="email"), a control prop (textarea, select, checkbox, switch, radiogroup) or put the control inside: <Field label="Email"><Input /></Field>.',
  ],
  [
    "accessible-name",
    "iconButton",
    "<IconButton><X /></IconButton>",
    'This <IconButton> has no text, so screen readers announce it only as "button". Add an aria-label that says what it does, e.g. <IconButton aria-label="Delete">.',
  ],
  [
    "accessible-name",
    "spinner",
    "<Spinner />",
    'This <Spinner> has no aria-label, so screen readers cannot say what is loading. Add one, e.g. aria-label="Loading results", or aria-hidden="true" when text next to it already says so.',
  ],
  ["accessible-name", "progress", "<Progress value={40} />", 'This <Progress> has no aria-label, so screen readers announce a percentage without saying of what. Add one, e.g. aria-label="Upload progress".'],
  [
    "accessible-name",
    "field",
    '<Row><Input placeholder="Search" /></Row>',
    'This <Input> has no label, so screen readers do not say what it is for (a placeholder is not a label). Use a <Field label="..."> or a <Label> around it, or add an aria-label.',
  ],
  [
    "accessible-name",
    "segmented",
    '<Row><SegmentedControl><SegmentedControlItem value="a">A</SegmentedControlItem></SegmentedControl></Row>',
    'This <SegmentedControl> has no name, so screen readers announce only "radio group". Add an aria-label that says what it chooses, e.g. aria-label="View", or put it in a <Field label="...">.',
  ],
  ["button-type", "noType", "<form><Button>Cancel</Button></form>", 'This <Button> is inside a form and has no type, so clicking it submits the form. Add type="button", or type="submit" if it should submit.'],
  [
    "no-clickable-card",
    "clickable",
    "<Card onClick={open}>x</Card>",
    'This <Card> has onClick but is neither a link nor a button, so keyboard and screen reader users cannot use it. Use href to open a page, tag="button" for an action, or put a <Button> inside.',
  ],
  [
    "no-nested-interactive",
    "nested",
    '<Link href="/docs"><Button>Docs</Button></Link>',
    'This <Button> is inside <Link>: a link or button inside another one cannot be clicked or focused reliably, and screen readers announce it badly. Keep one element, e.g. <Button href="/docs" tag={Link}> instead of a Button inside a Link.',
  ],
];

/**
 * The messages that name a prop @vaneui/ui renamed, for a file whose library has the new name.
 * @type {typeof CATALOG}
 */
const RENAMED = [
  [
    "no-clickable-card",
    "clickable",
    "<Card onClick={open}>x</Card>",
    'This <Card> has onClick but is neither a link nor a button, so keyboard and screen reader users cannot use it. Use href to open a page, as="button" for an action, or put a <Button> inside.',
  ],
  [
    "no-nested-interactive",
    "nested",
    '<Link href="/docs"><Button>Docs</Button></Link>',
    'This <Button> is inside <Link>: a link or button inside another one cannot be clicked or focused reliably, and screen readers announce it badly. Keep one element, e.g. <Button href="/docs" as={Link}> instead of a Button inside a Link.',
  ],
  [
    "prefer-layout-component",
    "flex",
    '<nav className="flex flex-col gap-2" />',
    'This <nav> builds a flex layout with classes ("flex flex-col gap-2"). Use <Col as="nav"> (or <Stack as="nav">, which adds padding) instead and set the gap and alignment with props.',
  ],
  [
    "prefer-layout-component",
    "grid",
    '<ul className="grid grid-cols-3" />',
    'This <ul> builds a grid with classes ("grid grid-cols-3"). Use <Grid3 as="ul"> instead: it sets the columns and turns into one column on phones.',
  ],
  [
    "field-has-control",
    "noControl",
    '<Field label="Email" />',
    'This <Field> has no input, so only its label shows. Give it a type (type="email"), a control prop (textarea, select, checkbox, switch, radioGroup) or put the control inside: <Field label="Email"><Input /></Field>.',
  ],
  ["prefer-prop", "useProp", '<Card className="max-desktop:hidden">x</Card>', 'Replace the "max-desktop:hidden" class with the laptopHide prop: <Card laptopHide>.'],
];

const IMPORTS = "Button, Card, Col, Container, Field, IconButton, Input, Link, Progress, Row, SegmentedControl, SegmentedControlItem, Spinner, Stack, Text";

/**
 * @param {string} rule
 * @param {string} code
 * @param {string} [file]
 */
function lint(rule, code, file = filename) {
  const linter = new Linter({ configType: "flat" });
  return linter.verify(
    `import { ${IMPORTS} } from "@vaneui/ui";\n${code}`,
    [{ files: ["**/*.tsx"], languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } }, plugins: { "@vaneui": plugin }, rules: { [`@vaneui/${rule}`]: "error" } }],
    file,
  );
}

describe("messages", () => {
  for (const [rule, messageId, code, message] of CATALOG) {
    it(`${rule} ${messageId}`, () => {
      const out = lint(rule, code);
      assert.deepEqual(
        out.map((m) => [m.messageId, m.message]),
        [[messageId, message]],
      );
    });
  }

  for (const [rule, messageId, code, message] of RENAMED) {
    it(`${rule} ${messageId}, with the new prop names`, () => {
      assert.deepEqual(
        lint(rule, code, renamedFilename).map((m) => [m.messageId, m.message]),
        [[messageId, message]],
      );
    });
  }

  it("lists every message of every rule", () => {
    const listed = new Set(CATALOG.map(([rule, id]) => `${rule}/${id}`));
    for (const [rule, mod] of Object.entries(plugin.rules ?? {})) {
      for (const id of Object.keys(/** @type {any} */ (mod).meta.messages)) {
        // A suggestion's title is checked in the rule's own tests.
        if (rule === "no-conflicting-props" && id === "usePadding") continue;
        assert.ok(listed.has(`${rule}/${id}`), `${rule}/${id} is not in the catalog`);
      }
    }
  });

  it("writes every message as full sentences that name the component and the fix", () => {
    for (const [rule, id, , message] of [...CATALOG, ...RENAMED]) {
      const where = `${rule}/${id}`;
      assert.ok(message.endsWith("."), `${where}: ends with a full stop`);
      assert.ok(!message.includes("{{"), `${where}: every placeholder is filled`);
      assert.match(message, /<[A-Za-z]/, `${where}: names the element`);
      assert.match(message, /\b(?:Use|Add|Remove|Replace|Keep|Give)\b/, `${where}: says what to do`);
      assert.ok(message.length <= 240, `${where}: ${message.length} characters, keep it under 240`);
      assert.ok(!/[–—]/.test(message), `${where}: no long dashes`);
    }
  });
});
