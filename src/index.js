// @vaneui/eslint-plugin: rules for code that uses @vaneui/ui. Works in ESLint 9+ (flat
// config) and as an Oxlint JS plugin.

import fs from "node:fs";
import accessibleName from "./rules/accessible-name.js";
import buttonType from "./rules/button-type.js";
import fieldHasControl from "./rules/field-has-control.js";
import noClickableCard from "./rules/no-clickable-card.js";
import noConflictingProps from "./rules/no-conflicting-props.js";
import noDefaultProp from "./rules/no-default-prop.js";
import noDoublePadding from "./rules/no-double-padding.js";
import noNestedInteractive from "./rules/no-nested-interactive.js";
import noThemeClasses from "./rules/no-theme-classes.js";
import preferLayoutComponent from "./rules/prefer-layout-component.js";
import preferProp from "./rules/prefer-prop.js";
import stackedRowStretch from "./rules/stacked-row-stretch.js";

const { name, version } = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));

const rules = {
  "prefer-prop": preferProp,
  "no-default-prop": noDefaultProp,
  "no-conflicting-props": noConflictingProps,
  "no-theme-classes": noThemeClasses,
  "prefer-layout-component": preferLayoutComponent,
  "no-double-padding": noDoublePadding,
  "stacked-row-stretch": stackedRowStretch,
  "field-has-control": fieldHasControl,
  "accessible-name": accessibleName,
  "button-type": buttonType,
  "no-clickable-card": noClickableCard,
  "no-nested-interactive": noNestedInteractive,
};

/** @type {Record<string, "error" | "warn">} */
const recommendedRules = {
  "@vaneui/prefer-prop": "warn",
  "@vaneui/no-default-prop": "warn",
  "@vaneui/no-conflicting-props": "error",
  "@vaneui/no-theme-classes": "warn",
  "@vaneui/prefer-layout-component": "warn",
  "@vaneui/no-double-padding": "warn",
  "@vaneui/stacked-row-stretch": "warn",
  "@vaneui/field-has-control": "error",
  "@vaneui/accessible-name": "error",
  "@vaneui/button-type": "error",
  "@vaneui/no-clickable-card": "error",
  "@vaneui/no-nested-interactive": "error",
};

/** @type {Record<string, "error">} */
const strictRules = Object.fromEntries(Object.keys(recommendedRules).map((rule) => [rule, "error"]));

/** @type {import("eslint").ESLint.Plugin & { configs: Record<string, import("eslint").Linter.Config> }} */
const plugin = {
  meta: { name, version },
  rules,
  configs: {},
};

plugin.configs.recommended = { name: "@vaneui/recommended", plugins: { "@vaneui": plugin }, rules: recommendedRules };
plugin.configs.strict = { name: "@vaneui/strict", plugins: { "@vaneui": plugin }, rules: strictRules };

export default plugin;
