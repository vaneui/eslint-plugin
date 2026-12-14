import { INTERACTIVE, attribute, componentOf, docs, enclosingElements, forElements, has, stringValue, tagName } from "./util.js";

const CONTROLS = new Set(["Input", "Textarea", "Select", "Checkbox", "Switch", "Radio", "SegmentedControl"]);

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: { description: "No link or button inside another link or button", url: docs("no-nested-interactive") },
    schema: [],
    messages: {
      nested: "<{{name}}> inside <{{host}}> nests one interactive element in another, which browsers and screen readers handle badly. Use the tag and href props on one element: <Button href=\"/docs\" tag={Link}>.",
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
          (!outerName && (tag === "a" || tag === "button" || (tag === "Link" && has(o, "href"))));
        if (host) {
          context.report({ node: opening, messageId: "nested", data: { name, host: tag } });
          return;
        }
      }
    });
  },
};
