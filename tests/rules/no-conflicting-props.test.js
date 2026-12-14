// no-conflicting-props: two props of one category, where only one applies.

import { run } from "../helpers.js";

const head = 'import { Row, Text, Button, Card, Badge } from "@vaneui/ui";\n';

run("no-conflicting-props", "Row, Text, Button, Card, Badge", {
  valid: [
    "<Row paddingX>x</Row>",
    "<Button lg danger filled pill>x</Button>",
    // Border sides and margin sides combine.
    "<Card borderT borderB>x</Card>",
    "<Card marginT marginB>x</Card>",
    // A computed or false value is not counted.
    "<Text lg={big} xs>x</Text>",
    "<Text xs lg={false}>x</Text>",
    // Props of different categories that look alike.
    "<Text fontBold textCenter uppercase>x</Text>",
    // Not a VaneUI element.
    "<MyText xs lg>x</MyText>",
  ],
  invalid: [
    {
      code: "<Row paddingX paddingY>x</Row>",
      errors: [{ messageId: "paddingXY", data: { name: "Row" }, suggestions: [{ messageId: "usePadding", output: head + "<Row padding>x</Row>" }] }],
    },
    { code: "<Text xs lg>x</Text>", errors: [{ messageId: "conflict", data: { name: "Text", list: "xs lg", winner: "xs", label: "size" } }] },
    // The library's order decides, not the order in the JSX.
    { code: "<Text lg xs>x</Text>", errors: [{ messageId: "conflict", data: { name: "Text", list: "lg xs", winner: "xs", label: "size" } }] },
    { code: "<Button danger primary>x</Button>", errors: [{ messageId: "conflict", data: { name: "Button", list: "danger primary", winner: "primary", label: "appearance (color)" } }] },
    { code: "<Button filled ghost>x</Button>", errors: [{ messageId: "conflict" }] },
    { code: "<Badge pill sharp>x</Badge>", errors: [{ messageId: "conflict" }] },
    { code: "<Text fontBold fontLight>x</Text>", errors: [{ messageId: "conflict", data: { name: "Text", list: "fontBold fontLight", winner: "fontLight", label: "font weight" } }] },
    { code: "<Row itemsStart itemsEnd>x</Row>", errors: [{ messageId: "conflict" }] },
    // Three of one category: one report.
    { code: "<Text xs sm lg>x</Text>", errors: 1 },
    // Two categories in conflict: two reports.
    { code: "<Button sm lg danger success>x</Button>", errors: 2 },
    // A reset with a side prop: the reset wins.
    { code: "<Card noBorder borderT>x</Card>", errors: [{ messageId: "reset", data: { name: "Card", list: "noBorder borderT", reset: "noBorder", sides: "borderT", label: "border" } }] },
    { code: "<Card marginT noMargin>x</Card>", errors: [{ messageId: "reset" }] },
    // A spread does not hide two explicit props.
    { code: "<Text {...rest} xs lg>x</Text>", errors: 1 },
  ],
});
