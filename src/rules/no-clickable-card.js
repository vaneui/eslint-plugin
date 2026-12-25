import { docs, elementAttribute, elementProp, forElements, has, stringValue } from "./util.js";

// A Card rendered as one of these takes the keyboard by itself.
const FOCUSABLE_TAGS = new Set(["button", "a", "label", "summary"]);

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: { description: "A Card with onClick and no href cannot be reached with the keyboard", url: docs("no-clickable-card") },
    schema: [],
    messages: {
      clickable:
        'This <Card> has onClick but is neither a link nor a button, so keyboard and screen reader users cannot use it. Use href to open a page, {{as}}="button" for an action, or put a <Button> inside.',
    },
  },
  create(context) {
    return forElements(context, ({ opening, name, info }) => {
      if (name !== "Card" || !has(opening, "onClick") || has(opening, "href")) return;
      const tag = elementAttribute(info, opening);
      const tagValue = stringValue(tag);
      // as={Link} or another component: it decides what renders.
      if ((tag && tagValue === undefined) || (tagValue && FOCUSABLE_TAGS.has(tagValue))) return;
      if (has(opening, "role") && has(opening, "tabIndex")) return;
      context.report({ node: opening, messageId: "clickable", data: { as: elementProp(info) } });
    });
  },
};
