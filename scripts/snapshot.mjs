// Writes src/snapshot.json: the rule data read from the @vaneui/ui devDependency. The
// rules use it when the linted project's own @vaneui/ui cannot be loaded.
//
//   npm run snapshot
//
// Run it after updating the @vaneui/ui devDependency; the test suite fails while the
// snapshot is older than the installed release.

import fs from "node:fs";
import { createRequire } from "node:module";
import { snapshotFromLibrary } from "../src/model.js";

const require = createRequire(import.meta.url);
const ui = require("@vaneui/ui");
const { version } = require("@vaneui/ui/package.json");
const snap = snapshotFromLibrary(ui, version);
const out = new URL("../src/snapshot.json", import.meta.url);
fs.writeFileSync(out, `${JSON.stringify(snap)}\n`);
console.log(`Wrote ${Object.keys(snap.components).length} components from @vaneui/ui ${version} to src/snapshot.json`);
