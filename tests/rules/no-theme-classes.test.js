// no-theme-classes: Tailwind colors, font sizes, gap, padding, corners and borders on a VaneUI
// component whose props set them.

import { run } from "../helpers.js";

run("no-theme-classes", "Button, Col, Text, Row, Card, Badge, Stack, Overlay, Skeleton, Alert, Tooltip, Container, PageTitle, Breadcrumb", {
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
    // Components without appearance props take their color from a class.
    '<Overlay open className="bg-red-500/40" />',
    '<Overlay open className="bg-gradient-to-br from-black/80 to-transparent" />',
    '<Skeleton className="bg-gray-200" />',
    // The size of a layout box sets its gap and padding, not its text: the class is the way to
    // size the text inside.
    '<Row className="text-sm">x</Row>',
    '<Col className="text-lg">x</Col>',
    '<Card className="text-sm">x</Card>',
    // A zero on a component without that spacing of its own changes nothing a prop would.
    '<Col tag="ul" className="list-none p-0">x</Col>',
    '<Text className="p-0">x</Text>',
    // The library's own variables for things other than color.
    '<Text className="text-(length:--fs-lg)">x</Text>',
    '<Card className="bg-(--brand-surface)">x</Card>',
    // Corners on one side and border widths have no prop.
    '<Card className="rounded-t-lg rounded-b-none">x</Card>',
    '<Card className="border-2">x</Card>',
    // Components without shape or border props.
    '<Overlay open className="rounded-lg border" />',
    // A color that follows a parent or sibling (group-hover, peer-checked), or styles the
    // children: no prop can say that.
    '<Text className="group-hover:text-(--color-text-accent)">x</Text>',
    '<Card className="group-hover/card:bg-blue-50">x</Card>',
    '<Text className="peer-checked:text-blue-600">x</Text>',
    '<Card className="*:text-red-500 [&_svg]:text-red-500">x</Card>',
    // The app's own color variables, and the library's in a class of another kind or with a tint.
    '<Row className="bg-(--color-bg-glass)">x</Row>',
    '<Row className="border-(--color-text-primary)">x</Row>',
    '<Row className="bg-(--color-bg-tertiary)/50">x</Row>',
    '<Row className="bg-(--color-text-primary)">x</Row>',
    // A text color on a component whose appearance would paint its background too.
    '<Row className="text-(--color-text-tertiary)">x</Row>',
    '<Col className="text-(--color-text-accent)">x</Col>',
    // A filled color on a component that cannot be filled.
    '<Breadcrumb className="bg-(--color-bg-filled-primary)">x</Breadcrumb>',
    '<Row className="ring-2 ring-(--color-border-accent)">x</Row>',
    // A border color in a library variable: the only prop for it (the appearance) also changes
    // the text and background.
    '<Card className="border-(--color-border-primary)">x</Card>',
    '<Row border className="border-(--color-border-tertiary)">x</Row>',
    // A state of the component no prop sets.
    '<Card className="hover:bg-[var(--color-bg-tertiary)]">x</Card>',
    // A border color on a component without border props.
    '<Text className="border-b border-gray-200">x</Text>',
    // Classes the component adds itself belong to prefer-prop.
    '<Container className="mx-auto">x</Container>',
    '<PageTitle className="text-balance">x</PageTitle>',
  ],
  invalid: [
    { code: '<Button className="bg-red-500 text-white">x</Button>', errors: [{ messageId: "color", data: { cls: "bg-red-500", name: "Button" } }] },
    { code: '<Badge className="hover:bg-green-600/80">x</Badge>', errors: [{ messageId: "color" }] },
    { code: '<Card className="border-[#e5e7eb]">x</Card>', errors: [{ messageId: "color" }] },
    { code: '<Text className="text-lg">x</Text>', errors: [{ messageId: "fontSize", data: { cls: "text-lg", name: "Text" } }] },
    { code: '<Text className="text-[13px]">x</Text>', errors: [{ messageId: "fontSize" }] },
    { code: '<Col className="gap-6">x</Col>', errors: [{ messageId: "gap", data: { cls: "gap-6", name: "Col" } }] },
    { code: '<Card className="p-6">x</Card>', errors: [{ messageId: "padding", data: { cls: "p-6", name: "Card" } }] },
    { code: '<Stack className="p-6">x</Stack>', errors: [{ messageId: "padding", data: { cls: "p-6", name: "Stack" } }] },
    // A component with no padding by default gets the padding prop.
    { code: '<Col className="p-6 gap-6">x</Col>', errors: [{ messageId: "addPadding", data: { cls: "p-6", name: "Col" } }, { messageId: "gap" }] },
    {
      code: '<Row className="rounded-lg border p-3">x</Row>',
      errors: [
        { messageId: "radius", data: { cls: "rounded-lg", name: "Row" } },
        { messageId: "border", data: { cls: "border", name: "Row", prop: "border" } },
        { messageId: "addPadding", data: { cls: "p-3", name: "Row" } },
      ],
    },
    { code: '<Col className="p-0.5">x</Col>', errors: [{ messageId: "addPadding" }] },
    // The library's color of an appearance written by hand: the appearance prop sets it with the
    // matching text, border and hover colors.
    { code: '<Text className="text-(--color-text-tertiary)">x</Text>', errors: [{ messageId: "themeColor", data: { cls: "text-(--color-text-tertiary)", name: "Text", props: "tertiary" } }] },
    { code: '<Row className="bg-[var(--color-bg-filled-danger)]">x</Row>', errors: [{ messageId: "themeColor", data: { cls: "bg-[var(--color-bg-filled-danger)]", name: "Row", props: "danger filled" } }] },
    { code: '<Row className="border bg-(--color-bg-tertiary) border-(--color-border-tertiary)">x</Row>', errors: [{ messageId: "border" }, { messageId: "themeColor" }] },
    // A zero where the component has that spacing of its own: the no* prop removes it.
    { code: '<Button className="p-0">x</Button>', errors: [{ messageId: "noPadding", data: { cls: "p-0", name: "Button" } }] },
    { code: '<Row className="gap-0">x</Row>', errors: [{ messageId: "noGap", data: { cls: "gap-0", name: "Row" } }] },
    // The important mark does not hide a class.
    { code: '<Text className="!text-white/55">x</Text>', errors: [{ messageId: "color", data: { cls: "!text-white/55", name: "Text" } }] },
    { code: '<Card className="p-4!">x</Card>', errors: [{ messageId: "padding" }] },
    // A border drawn by a class is reported once, with its color.
    { code: '<Stack className="border border-white/30">x</Stack>', errors: [{ messageId: "border" }] },
    // A border color on a component that draws its border from a prop.
    { code: '<Card className="border-gray-200">x</Card>', errors: [{ messageId: "color" }] },
    // Corners by hand: the shape props follow the size.
    { code: '<Button className="rounded-md">x</Button>', errors: [{ messageId: "radius", data: { cls: "rounded-md", name: "Button" } }] },
    { code: '<Card className="rounded-[4px]">x</Card>', errors: [{ messageId: "radius" }] },
    { code: '<Badge className="rounded">x</Badge>', errors: [{ messageId: "radius" }] },
    // Borders by hand, side by side with the prop to use.
    { code: '<Stack className="border-t">x</Stack>', errors: [{ messageId: "border", data: { cls: "border-t", name: "Stack", prop: "borderT" } }] },
    { code: '<Col className="border-s">x</Col>', errors: [{ messageId: "border", data: { cls: "border-s", name: "Col", prop: "borderStart" } }] },
    // Alert and Tooltip size their text in the stylesheet.
    { code: '<Alert className="text-sm">x</Alert>', errors: [{ messageId: "fontSize", data: { cls: "text-sm", name: "Alert" } }] },
    { code: '<Tooltip className="text-xs">x</Tooltip>', errors: [{ messageId: "fontSize", data: { cls: "text-xs", name: "Tooltip" } }] },
    // One report per kind, however many classes of that kind.
    { code: '<Button className="bg-blue-600 text-white border-blue-700">x</Button>', errors: 1 },
    // Classes inside cn() count too.
    { code: '<Button className={cn("text-sm", active && "bg-blue-500")}>x</Button>', errors: [{ messageId: "fontSize" }, { messageId: "color" }] },
  ],
});
