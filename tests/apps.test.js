// Whole files through ESLint with the strict config: idiomatic code gets no report, and a file
// of known mistakes gets exactly the reports its "expect:" comments name.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tsParser from "@typescript-eslint/parser";
import plugin from "../src/index.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apps = path.join(root, "tests", "fixtures", "apps");

/** @type {import("eslint").ESLint.Options} */
const options = {
  cwd: root,
  overrideConfigFile: true,
  overrideConfig: [
    { files: ["**/*.tsx"], languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } } },
    { files: ["**/*.tsx"], ...plugin.configs.strict },
  ],
};
const eslint = new ESLint(options);

/**
 * The `/* expect: rule, rule *\/` comments of a fixture, as "line rule" strings.
 * @param {string} file
 */
function expected(file) {
  const out = [];
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  for (const [i, line] of lines.entries()) {
    const m = /\/\* expect: ([^*]+) \*\//.exec(line);
    if (!m) continue;
    for (const rule of m[1].split(",")) out.push(`${i + 1} @vaneui/${rule.trim()}`);
  }
  return out.sort();
}

describe("whole files", () => {
  it("reports nothing on idiomatic VaneUI code", async () => {
    const [result] = await eslint.lintFiles([path.join(apps, "clean.tsx")]);
    assert.deepEqual(
      result.messages.map((m) => `${m.line}:${m.column} ${m.ruleId} ${m.message}`),
      [],
    );
  });

  it("reports each marked mistake once, on its line, and nothing else", async () => {
    const file = path.join(apps, "mistakes.tsx");
    const [result] = await eslint.lintFiles([file]);
    assert.ok(!result.messages.some((m) => m.fatal), result.messages.map((m) => m.message).join("\n"));
    assert.deepEqual(result.messages.map((m) => `${m.line} ${m.ruleId}`).sort(), expected(file));
  });

  it("fixes the mistakes that have a fix, and the fixed file only keeps the rest", async () => {
    const file = path.join(apps, "mistakes.tsx");
    const fixer = new ESLint({ ...options, fix: true });
    const source = fs.readFileSync(file, "utf8");
    const [result] = await fixer.lintText(source, { filePath: file });
    const fixed = /** @type {string} */ (result.output);
    assert.match(fixed, /<Card \/\* expect: prefer-prop \*\/ minW0>/);
    assert.match(fixed, /<Button \/\* expect: no-default-prop \*\/>Export<\/Button>/);
    assert.match(fixed, /<Col \/\* expect: prefer-prop, no-default-prop \*\/ flex1>/);
    const left = result.messages.map((m) => m.ruleId);
    assert.ok(!left.includes("@vaneui/prefer-prop") && !left.includes("@vaneui/no-default-prop"), left.join(", "));
  });
});

describe("a ThemeProvider in another file", () => {
  it("leaves the props it changes alone and still reports the rest", async () => {
    const file = path.join(root, "tests", "fixtures", "providers", "root-literal", "src", "page.tsx");
    const [result] = await eslint.lintFiles([file]);
    assert.deepEqual(result.messages.map((m) => `${m.line} ${m.ruleId}`).sort(), expected(file));
  });

  it("counts only the providers that can wrap the file", async () => {
    const file = path.join(root, "tests", "fixtures", "providers", "scoped", "src", "page.tsx");
    const [result] = await eslint.lintFiles([file]);
    assert.deepEqual(result.messages.map((m) => `${m.line} ${m.ruleId}`).sort(), expected(file));
  });
});
