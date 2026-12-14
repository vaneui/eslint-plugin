// The rule data: read from the installed @vaneui/ui, the bundled snapshot, and themeDefaults.

import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { defaultsWith, modelFor, resolveThemeNode, snapshotFromLibrary, snapshotModel } from "../src/model.js";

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

  it("applies themeDefaults: a true prop replaces its category's default, a false one drops it", () => {
    const button = /** @type {any} */ (modelFor(path.join(here, "fixtures", "file.tsx")).components.get("Button"));
    const out = defaultsWith(button, { button: { main: { md: true, filled: true, insetRing: false } } });
    assert.ok(out.has("md") && !out.has("sm"));
    assert.ok(out.has("filled") && !out.has("outline"));
    assert.ok(!out.has("insetRing"));
    // Another component's node changes nothing.
    assert.equal(defaultsWith(button, { badge: { md: true } }), button.defaults);
  });
});
