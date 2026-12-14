// Every rule against valid and invalid code, through ESLint's RuleTester on node:test.

import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { RuleTester } from "eslint";
import tsParser from "@typescript-eslint/parser";
import plugin from "../src/index.js";

/** @type {any} */ (RuleTester).describe = describe;
/** @type {any} */ (RuleTester).it = it;
/** @type {any} */ (RuleTester).itOnly = it.only;

// A file inside this package, so the rules read the @vaneui/ui devDependency.
const filename = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "file.tsx");

const tester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
});

/**
 * Prefixes each case with the import line and sets the file name.
 * @param {string} imports
 * @returns {(c: string | { code: string, [k: string]: unknown }) => any}
 */
const withImport = (imports) => (c) => {
  const head = `import { ${imports} } from "@vaneui/ui";\n`;
  if (typeof c === "string") return { code: head + c, filename };
  return { ...c, code: head + c.code, filename, ...(typeof c.output === "string" ? { output: head + c.output } : {}) };
};

/**
 * @param {string} name
 * @param {string} imports
 * @param {{ valid: any[], invalid: any[] }} cases
 */
function run(name, imports, cases) {
  const rule = /** @type {any} */ (plugin.rules)?.[name];
  const wrap = withImport(imports);
  tester.run(name, rule, { valid: cases.valid.map(wrap), invalid: cases.invalid.map(wrap) });
}

run("prefer-prop", "Card, Col, Row, Img, Code, Badge, Text", {
  valid: [
    '<Card className="w-64">x</Card>',
    '<Col className="max-w-prose">x</Col>',
    // Not a VaneUI component.
    '<div className="min-w-0 flex-1" />',
    // Variants other than the library breakpoints are left alone.
    '<Row className="hover:flex-1">x</Row>',
  ],
  invalid: [
    {
      code: '<Card className="min-w-0 flex-1">x</Card>',
      output: '<Card minW0 flex1>x</Card>',
      errors: [{ messageId: "useProp" }, { messageId: "useProp" }],
    },
    {
      code: '<Col flex1 className="min-w-0 w-64">x</Col>',
      output: '<Col flex1 minW0 className="w-64">x</Col>',
      errors: [{ messageId: "useProp" }],
    },
    {
      code: '<Img src="a.png" alt="" className="hidden dark:block" />',
      output: '<Img src="a.png" alt="" hidden className="dark:block" />',
      errors: [{ messageId: "useProp" }],
    },
    {
      code: '<Col className="max-tablet:w-full">x</Col>',
      output: "<Col tabletWFull>x</Col>",
      errors: [{ message: '"max-tablet:w-full" in className: use the tabletWFull prop on <Col>.' }],
    },
    // The class repeats a default: removed, no prop added.
    { code: '<Code className="w-fit">x</Code>', output: "<Code>x</Code>", errors: [{ messageId: "isDefault" }] },
    { code: '<Row className="items-center gap-x-2">x</Row>', output: '<Row className="gap-x-2">x</Row>', errors: [{ messageId: "isDefault" }] },
    // The prop is already there.
    { code: '<Text breakWords className="break-words">x</Text>', output: "<Text breakWords>x</Text>", errors: [{ messageId: "alreadySet" }] },
    // Another prop of the category: reported, not fixed.
    { code: '<Row itemsStart className="items-center">x</Row>', output: null, errors: [{ messageId: "useProp" }] },
    // Not one static string: reported, not fixed.
    { code: '<Col className={cn("min-w-0", open && "w-64")}>x</Col>', output: null, errors: [{ messageId: "useProp" }] },
    { code: '<Badge className={"justify-center"}>x</Badge>', output: "<Badge justifyCenter>x</Badge>", errors: [{ messageId: "useProp" }] },
  ],
});

run("no-default-prop", "Button, Row, Th, Badge", {
  valid: [
    "<Button md>x</Button>",
    "<Row itemsStart>x</Row>",
    // A spread may set another prop of the category.
    "<Row {...props} itemsCenter>x</Row>",
    "<Button sm={isSmall}>x</Button>",
    {
      code: "<Badge secondary>x</Badge>",
      settings: { vaneui: { themeDefaults: { badge: { success: true } } } },
    },
  ],
  invalid: [
    { code: "<Button sm primary>x</Button>", output: "<Button>x</Button>", errors: 2 },
    { code: "<Row itemsCenter wrap>x</Row>", output: "<Row wrap>x</Row>", errors: [{ message: "itemsCenter is already the <Row> default: remove it." }] },
    { code: "<Th secondary fontMedium>x</Th>", output: "<Th secondary>x</Th>", errors: 1 },
    { code: "<Button sm={true}>x</Button>", output: "<Button>x</Button>", errors: 1 },
    {
      code: "<Button md>x</Button>",
      output: "<Button>x</Button>",
      settings: { vaneui: { themeDefaults: { button: { main: { md: true } } } } },
      errors: 1,
    },
  ],
});

run("no-conflicting-props", "Row, Text, Button, Card", {
  valid: ["<Row paddingX>x</Row>", "<Card borderT borderB>x</Card>", "<Text lg={big} xs>x</Text>"],
  invalid: [
    {
      code: "<Row paddingX paddingY>x</Row>",
      errors: [{ messageId: "paddingXY", suggestions: [{ messageId: "usePadding", output: 'import { Row, Text, Button, Card } from "@vaneui/ui";\n<Row padding>x</Row>' }] }],
    },
    { code: "<Text xs lg>x</Text>", errors: [{ message: "<Text xs lg>: these are all size props and only xs applies (the library's order decides, not the JSX order). Keep one." }] },
    {
      code: "<Button danger primary>x</Button>",
      errors: [{ message: "<Button danger primary>: these are all appearance props and only primary applies (the library's order decides, not the JSX order). Keep one." }],
    },
    { code: "<Card noBorder borderT>x</Card>", errors: [{ messageId: "reset" }] },
  ],
});

run("no-theme-classes", "Button, Col, Text, Row", {
  valid: ['<Col className="px-4 w-64">x</Col>', '<Text className="tracking-wide">x</Text>', '<div className="bg-red-500 p-4" />'],
  invalid: [
    { code: '<Button className="bg-red-500 text-white">x</Button>', errors: [{ messageId: "color" }] },
    { code: '<Text className="text-lg">x</Text>', errors: [{ messageId: "fontSize" }] },
    { code: '<Col className="p-6 gap-6">x</Col>', errors: [{ messageId: "padding" }, { messageId: "gap" }] },
  ],
});

run("prefer-layout-component", "Row", {
  valid: ['<div className="relative" />', '<div className="grid grid-cols-[1fr_auto]" />', '<span className="flex" />'],
  invalid: [
    { code: '<div className="flex items-center gap-2" />', errors: [{ messageId: "flex", data: { tag: "div", classes: "flex items-center gap-2", use: "Row", tagProp: "" } }] },
    { code: '<nav className="flex flex-col gap-2" />', errors: [{ messageId: "flex", data: { tag: "nav", classes: "flex flex-col gap-2", use: "Col (or Stack, which adds padding)", tagProp: ' with tag="nav"' } }] },
    { code: '<div className="grid grid-cols-3 gap-4" />', errors: [{ messageId: "grid" }] },
  ],
});

run("no-double-padding", "Card, CardBody, Stack, Col, ModalBody", {
  valid: [
    "<Card><Col>x</Col></Card>",
    "<Card noPadding><Stack>x</Stack></Card>",
    "<Card><Stack noPadding>x</Stack></Card>",
    // A Card built from parts leaves the padding to them.
    "<Card><CardBody><Col>x</Col></CardBody><Stack>y</Stack></Card>",
  ],
  invalid: [
    { code: "<Card><Col><Stack>x</Stack></Col></Card>", errors: [{ messageId: "double", data: { surface: "Card" } }] },
    { code: "<ModalBody>{items.map((i) => <Stack key={i}>x</Stack>)}</ModalBody>", errors: [{ messageId: "double", data: { surface: "ModalBody" } }] },
  ],
});

run("stacked-row-stretch", "Row, Card, Col, Button", {
  valid: [
    "<Row mobileStack itemsStretch><Card>a</Card><Card>b</Card></Row>",
    "<Row mobileStack><Button>a</Button></Row>",
    "<Row tabletStack><Col tabletWFull>a</Col><Col tabletWFull>b</Col></Row>",
    "<Row mobileStack><Card wFull>a</Card></Row>",
  ],
  invalid: [
    { code: "<Row mobileStack><Card>a</Card><Card>b</Card></Row>", errors: [{ messageId: "shrinks" }] },
    // mobileWFull does not cover the tablet range.
    { code: "<Row tabletStack><Col mobileWFull>a</Col></Row>", errors: [{ messageId: "shrinks" }] },
  ],
});

run("field-has-control", "Field, Input", {
  valid: ['<Field label="Email" type="email" />', '<Field label="Bio" textarea />', '<Field label="Email"><Input /></Field>', '<Field {...props} />'],
  invalid: [{ code: '<Field label="Email" />', errors: [{ messageId: "noControl" }] }],
});

run("accessible-name", "IconButton, Spinner, Progress, ModalCloseButton", {
  valid: [
    '<IconButton aria-label="Close"><X /></IconButton>',
    "<IconButton>Edit</IconButton>",
    '<Spinner aria-label="Loading" />',
    '<Spinner aria-hidden="true" />',
    "<Progress scrollProgress />",
    // The library names it "Close".
    "<ModalCloseButton />",
  ],
  invalid: [
    { code: "<IconButton><X /></IconButton>", errors: [{ messageId: "iconButton" }] },
    { code: "<Spinner secondary />", errors: [{ messageId: "status", data: { name: "Spinner" } }] },
    { code: "<Progress value={40} />", errors: [{ messageId: "status", data: { name: "Progress" } }] },
  ],
});

run("button-type", "Button, Card", {
  valid: ["<form><Button type=\"submit\">Save</Button></form>", "<Button>Save</Button>", '<form><Button href="/x">Docs</Button></form>'],
  invalid: [
    { code: "<form><Button>Cancel</Button></form>", errors: [{ messageId: "noType" }] },
    { code: '<Card tag="form"><Button>Cancel</Button></Card>', errors: [{ messageId: "noType" }] },
  ],
});

run("no-clickable-card", "Card", {
  valid: [
    '<Card href="/x" onClick={track}>x</Card>',
    '<Card tag="button" type="button" onClick={open}>x</Card>',
    "<Card tag={Link} onClick={track}>x</Card>",
  ],
  invalid: [{ code: "<Card onClick={open}>x</Card>", errors: [{ messageId: "clickable" }] }],
});

run("no-nested-interactive", "Button, Card, Link, IconButton", {
  valid: ['<Card href="/x"><Text>x</Text></Card>', '<Button href="/docs" tag={NextLink}>Docs</Button>', "<Card><Button>x</Button></Card>"],
  invalid: [
    { code: '<Link href="/docs"><Button>Docs</Button></Link>', errors: [{ messageId: "nested" }] },
    { code: '<Card href="/x"><IconButton aria-label="More" /></Card>', errors: [{ messageId: "nested" }] },
    { code: '<a href="/x"><Button>x</Button></a>', errors: [{ messageId: "nested", data: { name: "Button", host: "a" } }] },
  ],
});

// Aliased, namespace and per-component imports are checked, and nothing else.
tester.run("imports", /** @type {any} */ (plugin.rules)?.["no-default-prop"], {
  valid: [
    { code: 'import { Button } from "./my-button";\n<Button sm>x</Button>', filename },
    { code: "<Button sm>x</Button>", filename },
  ],
  invalid: [
    { code: 'import { Button as B } from "@vaneui/ui";\n<B sm>x</B>', output: 'import { Button as B } from "@vaneui/ui";\n<B>x</B>', filename, errors: 1 },
    { code: 'import * as V from "@vaneui/ui";\n<V.Button sm>x</V.Button>', output: 'import * as V from "@vaneui/ui";\n<V.Button>x</V.Button>', filename, errors: 1 },
    { code: 'import { Button } from "@vaneui/ui/button";\n<Button sm>x</Button>', output: 'import { Button } from "@vaneui/ui/button";\n<Button>x</Button>', filename, errors: 1 },
    {
      code: 'import { Button } from "@acme/ui";\n<Button sm>x</Button>',
      output: 'import { Button } from "@acme/ui";\n<Button>x</Button>',
      filename,
      settings: { vaneui: { importSources: ["@acme/ui"] } },
      errors: 1,
    },
  ],
});
