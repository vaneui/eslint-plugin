// no-default-prop: a prop that is already the component's default.

import { run } from "../helpers.js";

run("no-default-prop", "Button, Row, Th, Badge, Stack, Card, Link, Text, Chip", {
  valid: [
    // Not defaults.
    "<Button md>x</Button>",
    "<Row itemsStart>x</Row>",
    "<Chip primary>x</Chip>",
    "<Text primary>x</Text>",
    // A false or computed value is not a repeat.
    "<Button sm={false}>x</Button>",
    "<Button sm={isSmall}>x</Button>",
    // A spread may set another prop of the category, which this one overrides.
    "<Row {...props} itemsCenter>x</Row>",
    // Two props of one category are a conflict (no-conflicting-props), not a repeat.
    "<Button primary danger>x</Button>",
    // themeDefaults changed the default.
    { code: "<Badge secondary>x</Badge>", settings: { vaneui: { themeDefaults: { badge: { success: true } } } } },
    { code: "<Button sm>x</Button>", settings: { vaneui: { themeDefaults: { button: { main: { md: true } } } } } },
    { code: "<Card shadow>x</Card>", settings: { vaneui: { themeDefaults: { card: { main: { noShadow: true } } } } } },
    // Not a VaneUI element.
    "<button sm>x</button>",
  ],
  invalid: [
    { code: "<Button sm>x</Button>", output: "<Button>x</Button>", errors: [{ messageId: "isDefault", data: { prop: "sm", name: "Button" } }] },
    // Every repeated default goes in one fix.
    { code: "<Button sm primary outline>x</Button>", output: "<Button>x</Button>", errors: 3 },
    { code: "<Stack column gap padding>x</Stack>", output: "<Stack>x</Stack>", errors: 3 },
    { code: "<Card padding border shadow>x</Card>", output: "<Card shadow>x</Card>", errors: 2 },
    { code: "<Row itemsCenter flexWrap>x</Row>", output: "<Row flexWrap>x</Row>", errors: [{ messageId: "isDefault", data: { prop: "itemsCenter", name: "Row" } }] },
    { code: "<Th secondary fontMedium>x</Th>", output: "<Th secondary>x</Th>", errors: 1 },
    { code: '<Link href="/x" underline>x</Link>', output: '<Link href="/x">x</Link>', errors: 1 },
    { code: "<Badge secondary pill>x</Badge>", output: "<Badge>x</Badge>", errors: 2 },
    // An explicit true is the same as the bare prop.
    { code: "<Button sm={true}>x</Button>", output: "<Button>x</Button>", errors: 1 },
    // A default that themeDefaults set.
    { code: "<Button md>x</Button>", output: "<Button>x</Button>", settings: { vaneui: { themeDefaults: { button: { main: { md: true } } } } }, errors: 1 },
    // Across lines.
    { code: "<Button\n  sm\n  danger\n>x</Button>", output: "<Button\n  danger\n>x</Button>", errors: 1 },
  ],
});
