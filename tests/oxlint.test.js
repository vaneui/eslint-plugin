// The plugin as an Oxlint JS plugin: the same rules run through oxlint on a fixture.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { it } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bin = path.join(root, "node_modules", ".bin", process.platform === "win32" ? "oxlint.cmd" : "oxlint");

it("runs through oxlint jsPlugins", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vaneui-oxlint-"));
  try {
    const config = {
      jsPlugins: [path.join(root, "src", "index.js")],
      rules: { "@vaneui/prefer-prop": "warn", "@vaneui/no-default-prop": "warn", "@vaneui/no-conflicting-props": "error" },
    };
    const configPath = path.join(dir, ".oxlintrc.json");
    fs.writeFileSync(configPath, JSON.stringify(config));
    const fixture = path.join(root, "tests", "fixtures", "oxlint", "App.tsx");
    let out = "";
    try {
      out = execFileSync(bin, ["-c", configPath, "--format", "json", fixture], { cwd: root, encoding: "utf8" });
    } catch (e) {
      // oxlint exits 1 when it reports an error.
      out = /** @type {any} */ (e).stdout ?? "";
    }
    const { diagnostics = [] } = JSON.parse(out);
    const codes = diagnostics.map((/** @type {any} */ d) => d.code).sort();
    assert.ok(codes.some((/** @type {string} */ c) => c.includes("prefer-prop")), out);
    assert.ok(codes.some((/** @type {string} */ c) => c.includes("no-default-prop")), out);
    assert.ok(codes.some((/** @type {string} */ c) => c.includes("no-conflicting-props")), out);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
