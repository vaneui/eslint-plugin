// prefer-layout-component: a plain element laid out with flex or grid classes.

import { run } from "../helpers.js";

run("prefer-layout-component", "Row", {
  valid: [
    '<div className="relative" />',
    // Inline elements and inline-flex are not layout boxes.
    '<span className="flex" />',
    '<div className="inline-flex" />',
    // Only from a breakpoint up: the layout props have no such variant.
    '<div className="md:flex" />',
    // Grid templates Grid2 to Grid6 cannot express.
    '<div className="grid grid-cols-[1fr_auto]" />',
    '<div className="grid grid-cols-12" />',
    '<div className="grid grid-rows-3" />',
    // A grid without columns stacks layers in one cell or centers its content.
    '<div className="lp-split relative grid" />',
    '<div className="grid place-items-center" />',
    '<div className="grid grid-cols-1" />',
    // VaneUI components and other components are not plain elements.
    '<Row className="flex" />',
    '<Box className="flex" />',
  ],
  invalid: [
    { code: '<div className="flex items-center gap-2" />', errors: [{ messageId: "flex", data: { tag: "div", classes: "flex items-center gap-2", use: "<Row>" } }] },
    { code: '<div className="flex flex-col gap-4" />', errors: [{ messageId: "flex", data: { tag: "div", classes: "flex flex-col gap-4", use: "<Col> (or <Stack>, which adds padding)" } }] },
    { code: '<nav className="flex flex-col gap-2" />', errors: [{ messageId: "flex", data: { tag: "nav", classes: "flex flex-col gap-2", use: '<Col tag="nav"> (or <Stack tag="nav">, which adds padding)' } }] },
    { code: '<ul className="flex gap-2" />', errors: [{ messageId: "flex", data: { tag: "ul", classes: "flex gap-2", use: '<Row tag="ul">' } }] },
    { code: '<div className="grid grid-cols-3 gap-4" />', errors: [{ messageId: "grid", data: { tag: "div", classes: "grid grid-cols-3 gap-4", grid: "Grid3", tagProp: "" } }] },
    { code: '<section className="grid grid-cols-2" />', errors: [{ messageId: "grid", data: { tag: "section", classes: "grid grid-cols-2", grid: "Grid2", tagProp: ' tag="section"' } }] },
    { code: '<ul className="grid grid-cols-6 max-mobile:grid-cols-1" />', errors: [{ messageId: "grid", data: { tag: "ul", classes: "grid grid-cols-6 max-mobile:grid-cols-1", grid: "Grid6", tagProp: ' tag="ul"' } }] },
    // Long class lists are cut after four classes.
    { code: '<div className="flex items-center justify-between gap-2 px-4 py-2" />', errors: [{ messageId: "flex", data: { tag: "div", classes: "flex items-center justify-between gap-2 ...", use: "<Row>" } }] },
    // Classes in cn() count too.
    { code: '<div className={cn("flex", open && "gap-2")} />', errors: [{ messageId: "flex" }] },
  ],
});
