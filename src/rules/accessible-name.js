import { attribute, docs, forElements, has, hasSpread, hasTextChild, stringValue } from "./util.js";

const NAMED_BY = ["aria-label", "aria-labelledby"];

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: { description: "IconButton, Spinner and Progress need a name for screen readers", url: docs("accessible-name") },
    schema: [],
    messages: {
      iconButton: "<IconButton> has no text, so screen readers announce it only as \"button\". Add aria-label.",
      status: "<{{name}}> needs an aria-label so screen readers can announce it.",
    },
  },
  create(context) {
    return forElements(context, ({ opening, element, name }) => {
      if (hasSpread(opening)) return;
      if (name === "IconButton") {
        if ([...NAMED_BY, "title"].some((p) => has(opening, p)) || hasTextChild(element)) return;
        context.report({ node: opening, messageId: "iconButton" });
      } else if (name === "Spinner" || name === "Progress") {
        const hidden = has(opening, "aria-hidden") && stringValue(attribute(opening, "aria-hidden")) !== "false";
        // A scroll progress bar is decoration: the library renders it aria-hidden.
        if (hidden || has(opening, "scrollProgress") || NAMED_BY.some((p) => has(opening, p))) return;
        context.report({ node: opening, messageId: "status", data: { name } });
      }
    });
  },
};
