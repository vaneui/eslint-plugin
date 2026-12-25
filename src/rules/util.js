import { defaultsFor, mayBeInside } from "../providers.js";

export * from "../jsx.js";
export { currentName } from "../model.js";

/**
 * Link to a rule's section of the README.
 * @param {string} rule
 */
export const docs = (rule) => `https://github.com/vaneui/eslint-plugin#${rule}`;

/**
 * Whether a prop is a default of the element for certain: the library's default, with
 * `settings.vaneui.themeDefaults` and the ThemeProviders around it applied, and no other
 * ThemeProvider in the project changing it; or the value a parent such as a Field or a Label
 * hands to it. `from(prop)` names that parent.
 * @param {import("eslint").Rule.RuleContext} context
 * @param {import("../model.js").ComponentModel} comp
 * @param {import("../jsx.js").FileInfo} info
 * @param {any} element
 * @returns {((prop: string) => boolean) & { from: (prop: string) => string | undefined }}
 */
export const defaultsOf = (context, comp, info, element) => defaultsFor(context, comp, info, element);

/**
 * Whether a Field or a Label is around the element, or may wrap it from another component: it then
 * gets its label (and id) from there.
 * @param {import("eslint").Rule.RuleContext} context
 * @param {import("../jsx.js").FileInfo} info
 * @param {any} element
 */
export const mayBeLabelled = (context, info, element) => mayBeInside(context, info, element, ["Field", "Label"]);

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

/** @type {Record<string, string>} */
const CATEGORY_LABELS = {
  appearance: "appearance (color)",
  variant: "variant",
  size: "size",
  shape: "shape",
  items: "align-items value",
  justify: "justify-content value",
  alignSelf: "align-self value",
  justifySelf: "justify-self value",
  display: "display value",
  flexDirection: "direction",
  fontWeight: "font weight",
  fontFamily: "font family",
  fontStyle: "font style",
  textAlign: "text alignment",
  textTransform: "text case",
  textDecoration: "text decoration",
  letterSpacing: "letter spacing",
  breakpoint: "stack breakpoint",
  responsiveWidth: "full-width breakpoint",
  hide: "hide breakpoint",
  show: "show breakpoint",
  aspect: "aspect ratio",
  focusVisible: "focus style",
  ring: "inset ring",
  wrap: "wrap setting",
};

/**
 * A prop category in words, for messages: `fontWeight` -> "font weight".
 * @param {string} category
 */
export function categoryLabel(category) {
  return CATEGORY_LABELS[category] ?? category.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
}
