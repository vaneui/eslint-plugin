import { childElements, docs, forElements, has, hasSpread, hasTextChild } from "./util.js";

const CONTROL_PROPS = ["type", "textInput", "textarea", "select", "checkbox", "switch", "radiogroup"];

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: { description: "A Field needs a control: a type, a control prop or a child", url: docs("field-has-control") },
    schema: [],
    messages: {
      noControl: '<Field> with no type, control prop or child renders only its label. Add type="text" (or email, password...), a control prop (textarea, select, checkbox, switch) or put the control inside.',
    },
  },
  create(context) {
    return forElements(context, ({ opening, element, name }) => {
      if (name !== "Field" || hasSpread(opening) || has(opening, "children")) return;
      if (CONTROL_PROPS.some((p) => has(opening, p)) || hasTextChild(element) || childElements(element).length) return;
      context.report({ node: opening, messageId: "noControl" });
    });
  },
};
