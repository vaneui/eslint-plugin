import { defaultsWith } from "../model.js";

export * from "../jsx.js";

/**
 * Link to a rule's section of the README.
 * @param {string} rule
 */
export const docs = (rule) => `https://github.com/vaneui/eslint-plugin#${rule}`;

/**
 * The component's defaults with the app's `settings.vaneui.themeDefaults` applied.
 * @param {import("../model.js").ComponentModel} comp
 * @param {import("../jsx.js").FileInfo} info
 */
export const defaultsOf = (comp, info) => defaultsWith(comp, info.settings.themeDefaults);

/**
 * A fix that removes an attribute and the whitespace before it.
 * @param {import("eslint").Rule.RuleContext} context
 * @param {import("estree-jsx").JSXAttribute} attr
 * @returns {import("eslint").Rule.ReportFixer}
 */
export function removeAttribute(context, attr) {
  return (fixer) => {
    const [start, end] = /** @type {[number, number]} */ (attr.range);
    const before = context.sourceCode.text.slice(0, start).match(/\s*$/)?.[0].length ?? 0;
    return fixer.removeRange([start - before, end]);
  };
}

/** Components that pad their content by default. A Card built from parts leaves the padding to them. */
export const PADDED = new Set(["Card", "Stack", "CardHeader", "CardBody", "CardFooter", "ModalHeader", "ModalBody", "ModalFooter"]);

/** VaneUI components that render a link or a button. */
export const INTERACTIVE = new Set(["Button", "IconButton", "NavLink", "Link", "MenuItem", "ModalCloseButton"]);
