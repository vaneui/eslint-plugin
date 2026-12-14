// no-theme-classes: Tailwind colors, font sizes, gap and padding classes on a VaneUI component.

import { run } from "../helpers.js";

run("no-theme-classes", "Button, Col, Text, Row, Card, Badge", {
  valid: [
    // Layout classes no prop covers.
    '<Col className="px-4 w-64">x</Col>',
    '<Row className="gap-x-4 gap-y-2">x</Row>',
    '<Text className="tracking-wide">x</Text>',
    // text-* classes that are not colors or sizes.
    '<Text className="text-balance text-pretty">x</Text>',
    // A color from a CSS variable.
    '<Card className="bg-[var(--brand)]">x</Card>',
    // gap and padding on components that have no such prop.
    '<Text className="p-2">x</Text>',
    // Not a VaneUI element.
    '<div className="bg-red-500 p-4 text-lg gap-2" />',
    // A class that one prop emits belongs to prefer-prop.
    '<Text className="text-center">x</Text>',
  ],
  invalid: [
    { code: '<Button className="bg-red-500 text-white">x</Button>', errors: [{ messageId: "color", data: { cls: "bg-red-500", name: "Button" } }] },
    { code: '<Badge className="hover:bg-green-600/80">x</Badge>', errors: [{ messageId: "color" }] },
    { code: '<Card className="border-[#e5e7eb]">x</Card>', errors: [{ messageId: "color" }] },
    { code: '<Text className="text-lg">x</Text>', errors: [{ messageId: "fontSize", data: { cls: "text-lg", name: "Text" } }] },
    { code: '<Text className="text-[13px]">x</Text>', errors: [{ messageId: "fontSize" }] },
    { code: '<Col className="gap-6">x</Col>', errors: [{ messageId: "gap", data: { cls: "gap-6", name: "Col" } }] },
    { code: '<Card className="p-6">x</Card>', errors: [{ messageId: "padding", data: { cls: "p-6", name: "Card" } }] },
    { code: '<Col className="p-6 gap-6">x</Col>', errors: [{ messageId: "padding" }, { messageId: "gap" }] },
    // One report per kind, however many classes of that kind.
    { code: '<Button className="bg-blue-600 text-white border-blue-700">x</Button>', errors: 1 },
    // Classes inside cn() count too.
    { code: '<Button className={cn("text-sm", active && "bg-blue-500")}>x</Button>', errors: [{ messageId: "fontSize" }, { messageId: "color" }] },
  ],
});
