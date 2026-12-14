import { INTERACTIVE, attribute, componentOf, docs, enclosingElements, forElements, has, stringValue, tagName } from "./util.js";

const CONTROLS = new Set(["Input", "Textarea", "Select", "Checkbox", "Switch", "Radio", "SegmentedControl"]);

/**
 * A router's link component (`Link`, `NextLink`, `RouterLink`...) with a destination.
 * @param {import("estree-jsx").JSXOpeningElement} opening
 * @param {string} tag
 */
const isRouterLink = (opening, tag) => /^[A-Z]\w*Link$/.test(tag.split(".").pop() ?? "") && (has(opening, "href") || has(opening, "to"));

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: { description: "No link or button inside another link or button", url: docs("no-nested-interactive") },
    schema: [],
    messages: {
      nested:
        'This <{{name}}> is inside <{{host}}>: a link or button inside another one cannot be clicked or focused reliably, and screen readers announce it badly. Keep one element, e.g. <Button href="/docs" tag={Link}> instead of a Button inside a Link.',
    },
  },
  create(context) {
    return forElements(context, ({ opening, element, name, info }) => {
      const self = INTERACTIVE.has(name) || CONTROLS.has(name) || ((name === "Card" || name === "Chip" || name === "Badge") && has(opening, "href"));
      if (!self) return;
      for (const outer of enclosingElements(element)) {
        const o = outer.openingElement;
        const outerName = componentOf(info, o);
        const tag = tagName(o);
        const outerTag = stringValue(attribute(o, "tag"));
        const host =
          (outerName && (INTERACTIVE.has(outerName) || has(o, "href"))) ||
          (outerName && (outerTag === "button" || outerTag === "a")) ||
          (!outerName && (tag === "a" || tag === "button" || isRouterLink(o, tag)));
        if (host) {
          context.report({ node: opening, messageId: "nested", data: { name, host: tag } });
          return;
        }
      }
    });
  },
};
