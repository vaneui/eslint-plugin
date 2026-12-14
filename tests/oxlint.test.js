// The plugin as an Oxlint JS plugin: the same fixtures through oxlint give the same reports
// as through ESLint, and `oxlint --fix` applies the same fixes.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import plugin from "../src/index.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apps = path.join(root, "tests", "fixtures", "apps");
// The package's JS entry, run with this Node: on Windows a `.cmd` shim cannot be started
// without a shell.
const bin = path.join(root, "node_modules", "oxlint", "bin", "oxlint");
// The config sits next to the fixtures and names the plugin by a relative path, which oxlint
// resolves from the config file on every platform.
const config = path.join(root, "tests", "fixtures", `.oxlintrc-${process.pid}.json`);

/**
 * Runs oxlint and returns this plugin's reports as "line rule" strings.
 * @param {string[]} args
 */
function oxlint(...args) {
  let out = "";
  try {
    out = execFileSync(process.execPath, [bin, "-c", config, "--format", "json", ...args], {
      cwd: root,
      encoding: "utf8",
    });
  } catch (e) {
    // oxlint exits 1 when it reports an error, with the report on stdout. Anything else
    // (oxlint missing, a crash) fails with what it printed.
    const err = /** @type {any} */ (e);
    if (!err.stdout) throw new Error(`oxlint did not run: ${err.stderr || err.message}`);
    out = err.stdout;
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
  for (const [i, line] of fs.readFileSync(file, "utf8").split(/\r?\n/).entries()) {
    const m = /\/\* expect: ([^*]+) \*\//.exec(line);
    if (m) for (const rule of m[1].split(",")) out.push(`${i + 1} @vaneui/${rule.trim()}`);
  }
  return out.sort();
}

describe("oxlint", () => {
  before(() => {
    const rules = Object.fromEntries(Object.keys(plugin.rules ?? {}).map((r) => [`@vaneui/${r}`, "error"]));
    fs.writeFileSync(config, JSON.stringify({ jsPlugins: ["../../src/index.js"], rules }));
  });
  after(() => fs.rmSync(config, { force: true }));

  it("reports nothing on idiomatic VaneUI code", () => {
    assert.deepEqual(oxlint(path.join(apps, "clean.tsx")), []);
  });

  it("reports each marked mistake once, on its line", () => {
    const file = path.join(apps, "mistakes.tsx");
    assert.deepEqual(oxlint(file), expected(file));
  });

  it("reads a ThemeProvider in another file of the project", () => {
    const file = path.join(root, "tests", "fixtures", "providers", "root-literal", "src", "page.tsx");
    assert.deepEqual(oxlint(file), expected(file));
  });

  it("counts only the providers that can wrap the file", () => {
    const file = path.join(root, "tests", "fixtures", "providers", "scoped", "src", "page.tsx");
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
