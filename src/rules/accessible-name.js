import { attrName, attribute, attributes, componentOf, docs, enclosingElements, forElements, has, hasSpread, hasTextChild, mayBeLabelled, stringValue, tagName } from "./util.js";

const NAMED_BY = ["aria-label", "aria-labelledby"];
const FIELDS = new Set(["Input", "Textarea", "Select"]);
// Input types the browser names from their value, or that are never shown.
const SELF_NAMED = new Set(["hidden", "submit", "button", "reset", "image"]);

// A prop of your own component that may name the field it wraps.
const LABEL_PROP = /^(?:label|legend|title|heading|caption)$/i;

/**
 * True for an id, a label around it here or elsewhere, or no element around it at all.
 * @param {import("eslint").Rule.RuleContext} context
 * @param {import("./util.js").FileInfo} info
 * @param {any} element
 */
function labelledElsewhere(context, info, element) {
  if (has(element.openingElement, "id")) return true;
  const around = enclosingElements(element);
  if (!around.length) return true;
  for (const e of around) {
    const tag = tagName(e.openingElement);
    if (tag === "label") return true;
    if (/^[A-Z]/.test(tag) && !componentOf(info, e.openingElement) && attributes(e.openingElement).some((a) => LABEL_PROP.test(attrName(a)))) return true;
  }
  return mayBeLabelled(context, info, element);
}

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: { description: "IconButton, Spinner, Progress, SegmentedControl and form fields need a name for screen readers", url: docs("accessible-name") },
    schema: [],
    messages: {
      iconButton:
        'This <IconButton> has no text, so screen readers announce it only as "button". Add an aria-label that says what it does, e.g. <IconButton aria-label="Delete">.',
      spinner:
        'This <Spinner> has no aria-label, so screen readers cannot say what is loading. Add one, e.g. aria-label="Loading results", or aria-hidden="true" when text next to it already says so.',
      progress:
        'This <Progress> has no aria-label, so screen readers announce a percentage without saying of what. Add one, e.g. aria-label="Upload progress".',
      field:
        'This <{{name}}> has no label, so screen readers do not say what it is for (a placeholder is not a label). Use a <Field label="..."> or a <Label> around it, or add an aria-label.',
      segmented:
        'This <SegmentedControl> has no name, so screen readers announce only "radio group". Add an aria-label that says what it chooses, e.g. aria-label="View", or put it in a <Field label="...">.',
    },
  },
  create(context) {
    return forElements(context, ({ opening, element, name, info }) => {
      if (hasSpread(opening)) return;
      if (FIELDS.has(name) || name === "SegmentedControl") {
        if ([...NAMED_BY, "title"].some((p) => has(opening, p))) return;
        if (name === "Input" && has(opening, "type")) {
          // A type the rules cannot read may be one of those.
          const type = stringValue(attribute(opening, "type"));
          if (type === undefined || SELF_NAMED.has(type)) return;
        }
        if (labelledElsewhere(context, info, element)) return;
        context.report(name === "SegmentedControl" ? { node: opening, messageId: "segmented" } : { node: opening, messageId: "field", data: { name } });
        return;
      }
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
