// The configs and the README cover every rule, and every rule links to its README section.

import assert from "node:assert/strict";
import fs from "node:fs";
import { it } from "node:test";
import plugin from "../src/index.js";

// Line endings as git checks the file out: CRLF on Windows with core.autocrlf.
const readme = fs.readFileSync(new URL("../README.md", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const rules = Object.keys(plugin.rules ?? {});

it("puts every rule in recommended and strict", () => {
  for (const config of ["recommended", "strict"]) {
    const set = Object.keys(/** @type {any} */ (plugin.configs)[config].rules ?? {});
    assert.deepEqual(set.sort(), rules.map((r) => `@vaneui/${r}`).sort(), config);
  }
  assert.ok(Object.values(/** @type {any} */ (plugin.configs).strict.rules ?? {}).every((level) => level === "error"));
});

it("documents every rule in the README, with the level and fix marks of the code", () => {
  for (const name of rules) {
    const rule = /** @type {any} */ (plugin.rules)[name];
    assert.ok(readme.includes(`\n### \`${name}\`\n`), `README has no section for ${name}`);
    assert.equal(rule.meta.docs.url, `https://github.com/vaneui/eslint-plugin#${name}`);
    const row = readme.split("\n").find((line) => line.startsWith(`| [\`${name}\`]`));
    assert.ok(row, `README rules table has no row for ${name}`);
    const level = /** @type {any} */ (/** @type {any} */ (plugin.configs).recommended.rules)[`@vaneui/${name}`];
    assert.equal(row.includes("❌"), level === "error", `${name}: level mark`);
    assert.equal(row.includes("🔧"), rule.meta.fixable === "code", `${name}: fix mark`);
    assert.equal(row.includes("💡"), rule.meta.hasSuggestions === true, `${name}: suggestion mark`);
  }
});

it("names the package and its version in meta", () => {
  const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.deepEqual(plugin.meta, { name: pkg.name, version: pkg.version });
});
