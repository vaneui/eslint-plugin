import { attribute, docs, forElements, has, hasSpread, hasTextChild, stringValue } from "./util.js";

const NAMED_BY = ["aria-label", "aria-labelledby"];

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: { description: "IconButton, Spinner and Progress need a name for screen readers", url: docs("accessible-name") },
    schema: [],
    messages: {
      iconButton:
        'This <IconButton> has no text, so screen readers announce it only as "button". Add an aria-label that says what it does, e.g. <IconButton aria-label="Delete">.',
      spinner:
        'This <Spinner> has no aria-label, so screen readers cannot say what is loading. Add one, e.g. aria-label="Loading results", or aria-hidden="true" when text next to it already says so.',
      progress:
        'This <Progress> has no aria-label, so screen readers announce a percentage without saying of what. Add one, e.g. aria-label="Upload progress".',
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
        context.report({ node: opening, messageId: name === "Spinner" ? "spinner" : "progress" });
      }
    });
  },
};
