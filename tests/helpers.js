// Shared setup for the rule tests: ESLint's RuleTester on node:test, a TSX parser, and a file
// name inside this package so the rules read the @vaneui/ui devDependency.

import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { RuleTester } from "eslint";
import tsParser from "@typescript-eslint/parser";
import plugin from "../src/index.js";

/** @type {any} */ (RuleTester).describe = describe;
/** @type {any} */ (RuleTester).it = it;
/** @type {any} */ (RuleTester).itOnly = it.only;

export const filename = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "file.tsx");

/** A file of a project whose @vaneui/ui is from before the new prop names (`as`, `prefix`, `laptopHide`...). */
export const olderFilename = path.join(path.dirname(filename), "older", "src", "file.tsx");

export const tester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
});

/**
 * @typedef {string | { code: string, output?: string | null, [k: string]: unknown }} Case
 */

/**
 * Runs a rule over cases that must not report (`valid`) and cases that must (`invalid`).
 * Each case gets `import { <imports> } from "@vaneui/ui";` on its first line.
 * @param {string} name Rule name without the plugin prefix.
 * @param {string} imports
 * @param {{ valid: Case[], invalid: Case[] }} cases
 * @param {string} [file] The linted file, for the @vaneui/ui it resolves.
 */
export function run(name, imports, cases, file = filename) {
  const rule = /** @type {any} */ (plugin.rules)?.[name];
  if (!rule) throw new Error(`No rule ${name}`);
  const head = `import { ${imports} } from "@vaneui/ui";\n`;
  /** @param {Case} c */
  const wrap = (c) => {
    if (typeof c === "string") return { code: head + c, filename: file };
    return { filename: file, ...c, code: head + c.code, ...(typeof c.output === "string" ? { output: head + c.output } : {}) };
  };
  tester.run(name, rule, { valid: cases.valid.map(wrap), invalid: /** @type {any[]} */ (cases.invalid.map(wrap)) });
}
