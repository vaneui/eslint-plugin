import { attribute, docs, enclosingElements, forElements, has, hasSpread, stringValue, tagName } from "./util.js";

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: { description: "A Button inside a form needs a type, or it submits the form", url: docs("button-type") },
    schema: [],
    messages: {
      noType: '<{{name}}> inside a form has no type, so the browser treats it as a submit button. Add type="button", or type="submit" on the one that submits.',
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
