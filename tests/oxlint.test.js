// The plugin as an Oxlint JS plugin: the same fixtures through oxlint give the same reports
// as through ESLint, and `oxlint --fix` applies the same fixes.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import plugin from "../src/index.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apps = path.join(root, "tests", "fixtures", "apps");
const bin = path.join(root, "node_modules", ".bin", process.platform === "win32" ? "oxlint.cmd" : "oxlint");

/** @type {string} */
let dir;
/** @type {string} */
let config;

/**
 * Runs oxlint and returns this plugin's reports as "line rule" strings.
 * @param {string[]} args
 */
function oxlint(...args) {
  let out = "";
  try {
    out = execFileSync(bin, ["-c", config, "--format", "json", ...args], { cwd: root, encoding: "utf8" });
  } catch (e) {
    // oxlint exits 1 when it reports an error.
    out = /** @type {any} */ (e).stdout ?? "";
  }
  /** @type {{ diagnostics: { code: string, message: string, labels: { span: { line: number } }[] }[] }} */
  const { diagnostics } = JSON.parse(out);
  return diagnostics
    .filter((d) => d.code.startsWith("@vaneui("))
    .map((d) => `${d.labels[0].span.line} ${d.code.replace(/^@vaneui\((.+)\)$/, "@vaneui/$1")}`)
    .sort();
}

/** @param {string} file */
function expected(file) {
  const out = [];
  for (const [i, line] of fs.readFileSync(file, "utf8").split("\n").entries()) {
    const m = /\/\* expect: ([^*]+) \*\//.exec(line);
    if (m) for (const rule of m[1].split(",")) out.push(`${i + 1} @vaneui/${rule.trim()}`);
  }
  return out.sort();
}

describe("oxlint", () => {
  before(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "vaneui-oxlint-"));
    config = path.join(dir, ".oxlintrc.json");
    const rules = Object.fromEntries(Object.keys(plugin.rules ?? {}).map((r) => [`@vaneui/${r}`, "error"]));
    fs.writeFileSync(config, JSON.stringify({ jsPlugins: [path.join(root, "src", "index.js")], rules }));
  });
  after(() => fs.rmSync(dir, { recursive: true, force: true }));

  it("reports nothing on idiomatic VaneUI code", () => {
    assert.deepEqual(oxlint(path.join(apps, "clean.tsx")), []);
  });

  it("reports each marked mistake once, on its line", () => {
    const file = path.join(apps, "mistakes.tsx");
    assert.deepEqual(oxlint(file), expected(file));
  });

  it("applies the fixes with --fix", () => {
    const copy = path.join(apps, `.fix-${process.pid}.tsx`);
    fs.copyFileSync(path.join(apps, "mistakes.tsx"), copy);
    try {
      oxlint("--fix", copy);
      const fixed = fs.readFileSync(copy, "utf8");
      assert.match(fixed, /<Card \/\* expect: prefer-prop \*\/ minW0>/);
      assert.match(fixed, /<Button \/\* expect: no-default-prop \*\/>Export<\/Button>/);
    } finally {
      fs.rmSync(copy, { force: true });
    }
  });
});
