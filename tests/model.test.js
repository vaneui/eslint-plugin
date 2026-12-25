// The rule data: read from the installed @vaneui/ui, the bundled snapshot, and themeDefaults.

import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { defaultsWith, modelFor, resolveThemeNode, snapshotFromLibrary, snapshotModel } from "../src/model.js";
import { filename, olderFilename } from "./helpers.js";

const require = createRequire(import.meta.url);
const ui = require("@vaneui/ui");
const { version } = require("@vaneui/ui/package.json");
const here = path.dirname(fileURLToPath(import.meta.url));

describe("model", () => {
  it("reads the installed library for a file inside a project that has it", () => {
    const model = modelFor(path.join(here, "fixtures", "file.tsx"));
    assert.equal(model.source, "installed");
    assert.equal(model.version, version);
  });

  it("falls back to the bundled snapshot where the library cannot be resolved", () => {
    const model = modelFor(path.parse(here).root);
    assert.equal(model.source, "snapshot");
  });

  it("ships a snapshot of the installed devDependency (run npm run snapshot after updating it)", () => {
    assert.equal(snapshotModel().version, version);
    const fresh = snapshotFromLibrary(ui, version);
    const bundled = require("../src/snapshot.json");
    assert.deepEqual(bundled, JSON.parse(JSON.stringify(fresh)));
  });

  it("finds a theme node for every exported component that has one", () => {
    const model = modelFor(path.join(here, "fixtures", "file.tsx"));
    for (const name of ["Button", "IconButton", "Card", "CardHeader", "Row", "Col", "Stack", "Grid3", "Badge", "Text", "Title", "Th", "Td", "Caption", "ModalBody", "ModalCloseButton", "MenuItem", "NavLink", "Input", "Field", "SegmentedControlItem", "AccordionItem"]) {
      assert.ok(model.components.has(name), `${name} has no model`);
    }
    assert.equal(resolveThemeNode(ui.defaultTheme, "Button")?.path, "button.main");
    assert.equal(resolveThemeNode(ui.defaultTheme, "CardHeader")?.path, "card.header");
    assert.equal(resolveThemeNode(ui.defaultTheme, "Thead")?.path, "table.thead");
  });

  it("maps the classes a prop emits to the prop", () => {
    const row = /** @type {any} */ (modelFor(path.join(here, "fixtures", "file.tsx")).components.get("Row"));
    assert.equal(row.classes.get("items-center"), "itemsCenter");
    assert.equal(row.classes.get("min-w-0"), "minW0");
    assert.equal(row.categories.get("paddingX"), "padding");
    assert.ok(row.defaults.has("itemsCenter"));
  });

  it("knows which components size their text with the size prop", () => {
    const { components } = modelFor(path.join(here, "fixtures", "file.tsx"));
    for (const name of ["Button", "Text", "Badge", "Input", "Th"]) assert.equal(components.get(name)?.sizesText, true, name);
    for (const name of ["Row", "Col", "Stack", "Card", "Section", "Overlay"]) assert.equal(components.get(name)?.sizesText, false, name);
    assert.equal(snapshotModel().components.get("Button")?.sizesText, true);
  });

  it("reads the class a prop mirrors when the prop adds several, and the show breakpoints", () => {
    const { components } = modelFor(path.join(here, "fixtures", "file.tsx"));
    assert.equal(components.get("Text")?.classes.get("truncate"), "truncate");
    assert.equal(components.get("Text")?.classes.get("text-nowrap"), undefined);
    assert.equal(components.get("Container")?.classes.get("w-screen"), "wScreen");
    assert.equal(components.get("Row")?.classes.get("mobile:hidden"), "mobileShow");
    assert.equal(components.get("Row")?.classes.get("max-mobile:hidden"), "mobileHide");
  });

  it("knows the classes a component adds whatever its props", () => {
    const { components } = modelFor(path.join(here, "fixtures", "file.tsx"));
    assert.ok(components.get("Container")?.builtIn.has("mx-auto"));
    assert.ok(components.get("Grid3")?.builtIn.has("max-mobile:grid-cols-1"));
    assert.ok(components.get("PageTitle")?.builtIn.has("text-balance"));
    // Classes of props, CSS-variable classes and marker classes are not built in.
    for (const cls of ["flex", "w-full", "items-center", "vane-row", "gap-(--gap)"]) assert.ok(!components.get("Row")?.builtIn.has(cls), cls);
    assert.ok(snapshotModel().components.get("Container")?.builtIn.has("mx-auto"));
  });

  it("knows which components an appearance paints a background on", () => {
    const { components } = modelFor(path.join(here, "fixtures", "file.tsx"));
    for (const name of ["Row", "Col", "Card", "Button", "Badge"]) assert.equal(components.get(name)?.surface, true, name);
    for (const name of ["Text", "Title", "Link", "List"]) assert.equal(components.get(name)?.surface, false, name);
    assert.equal(snapshotModel().components.get("Row")?.surface, true);
  });

  it("applies themeDefaults: a true prop replaces its category's default, a false one drops it", () => {
    const button = /** @type {any} */ (modelFor(path.join(here, "fixtures", "file.tsx")).components.get("Button"));
    const out = defaultsWith(button, { button: { main: { md: true, filled: true, insetRing: false } } });
    assert.ok(out.has("md") && !out.has("sm"));
    assert.ok(out.has("filled") && !out.has("outline"));
    assert.ok(!out.has("insetRing"));
    // Another component's node changes nothing.
    assert.equal(defaultsWith(button, { badge: { md: true } }), button.defaults);
  });

  it("reads a renamed prop as one prop with two names", () => {
    const model = modelFor(filename);
    const row = /** @type {any} */ (model.components.get("Row"));
    assert.equal(model.source, "installed");
    assert.equal(model.newNames, true);
    assert.equal(row.renamed.get("desktopHide"), "laptopHide");
    for (const name of ["laptopHide", "desktopHide"]) assert.equal(row.categories.get(name), "hide", name);
    // Classes and defaults hold the new name only.
    assert.equal(row.classes.get("max-desktop:hidden"), "laptopHide");
    assert.ok(![...row.classes.values()].some((prop) => row.renamed.has(prop)));
    assert.deepEqual([...defaultsWith(row, { row: { desktopHide: true } })].filter((p) => /Hide$/.test(p)), ["laptopHide"]);
    // The new name wins.
    assert.ok(!defaultsWith(row, { row: { laptopHide: false, desktopHide: true } }).has("laptopHide"));
  });

  it("knows the old names only for a library from before the new ones", () => {
    const row = /** @type {any} */ (modelFor(olderFilename).components.get("Row"));
    assert.equal(modelFor(olderFilename).newNames, false);
    assert.equal(row.classes.get("max-desktop:hidden"), "desktopHide");
    assert.ok(!row.categories.has("laptopHide"));
    const before = require(path.join(here, "fixtures", "older", "node_modules", "@vaneui", "ui"));
    assert.equal(snapshotFromLibrary(before, "1.0.0").renamed, undefined);
    assert.deepEqual(snapshotFromLibrary({ ...before, DeprecatedKeys: { tag: "as" } }, "1.0.0").renamed, { tag: "as" });
  });
});
