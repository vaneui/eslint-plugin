import { attribute, docs, enclosingElements, forElements, has, hasSpread, stringValue, tagName } from "./util.js";

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: { description: "A Button inside a form needs a type, or it submits the form", url: docs("button-type") },
    schema: [],
    messages: {
      noType: 'This <{{name}}> is inside a form and has no type, so clicking it submits the form. Add type="button", or type="submit" if it should submit.',
    },
  },
  create(context) {
    return forElements(context, ({ opening, element, name }) => {
      if ((name !== "Button" && name !== "IconButton") || hasSpread(opening)) return;
      if (has(opening, "type") || has(opening, "href") || stringValue(attribute(opening, "tag")) === "a") return;
      const inForm = enclosingElements(element).some(
        (el) => tagName(el.openingElement) === "form" || stringValue(attribute(el.openingElement, "tag")) === "form",
      );
      if (inForm) context.report({ node: opening, messageId: "noType", data: { name } });
    });
  },
};
