import { INTERACTIVE, componentOf, docs, elementAttribute, elementProp, enclosingElements, forElements, has, stringValue, tagName } from "./util.js";

const CONTROLS = new Set(["Input", "Textarea", "Select", "Checkbox", "Switch", "Radio", "SegmentedControl"]);

/**
 * A router's link component (`Link`, `NextLink`, `RouterLink`...) with a destination.
 * @param {import("estree-jsx").JSXOpeningElement} opening
 * @param {string} tag
 */
const isRouterLink = (opening, tag) => /^[A-Z]\w*Link$/.test(tag.split(".").pop() ?? "") && (has(opening, "href") || has(opening, "to"));

/**
 * What the `as` prop (`tag`, its old name) makes of a component: "interactive" for `a`, `button` or
 * a component (a router link), "inert" for any other element name, and "unknown" when it is
 * computed. Without the prop, null.
 * @param {import("./util.js").FileInfo} info
 * @param {import("estree-jsx").JSXOpeningElement} opening
 * @returns {"interactive" | "inert" | "unknown" | null}
 */
function elementKind(info, opening) {
  const a = elementAttribute(info, opening);
  if (!a) return null;
  const s = stringValue(a);
  if (s !== undefined) return s === "a" || s === "button" ? "interactive" : "inert";
  const e = a.value?.type === "JSXExpressionContainer" ? a.value.expression : null;
  if (e && (e.type === "Identifier" || e.type === "MemberExpression") && /^[A-Z]/.test(e.type === "Identifier" ? e.name : /** @type {any} */ (e.property).name ?? "")) return "interactive";
  return "unknown";
}

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: { description: "No link or button inside another link or button", url: docs("no-nested-interactive") },
    schema: [],
    messages: {
      nested:
        'This <{{name}}> is inside <{{host}}>: a link or button inside another one cannot be clicked or focused reliably, and screen readers announce it badly. Keep one element, e.g. <Button href="/docs" {{as}}={Link}> instead of a Button inside a Link.',
    },
  },
  create(context) {
    return forElements(context, ({ opening, element, name, info }) => {
      const kind = elementKind(info, opening);
      // `<Button as="span">` inside a link card: a label that looks like a button.
      if (kind === "inert" || kind === "unknown") return;
      const self = INTERACTIVE.has(name) || CONTROLS.has(name) || ((name === "Card" || name === "Chip" || name === "Badge") && has(opening, "href"));
      if (!self) return;
      for (const outer of enclosingElements(element)) {
        const o = outer.openingElement;
        const outerName = componentOf(info, o);
        const tag = tagName(o);
        const outerKind = elementKind(info, o);
        const host =
          (outerName && outerKind === "interactive") ||
          (outerName && outerKind === null && (INTERACTIVE.has(outerName) || has(o, "href"))) ||
          (!outerName && (tag === "a" || tag === "button" || isRouterLink(o, tag)));
        if (host) {
          context.report({ node: opening, messageId: "nested", data: { name, host: tag, as: elementProp(info) } });
          return;
        }
      }
    });
  },
};
