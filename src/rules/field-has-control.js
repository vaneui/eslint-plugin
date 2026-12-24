import { childElements, docs, forElements, has, hasSpread, hasTextChild } from "./util.js";

const CONTROL_PROPS = ["type", "textInput", "textarea", "select", "checkbox", "switch", "radioGroup", "radiogroup"];

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: { description: "A Field needs a control: a type, a control prop or a child", url: docs("field-has-control") },
    schema: [],
    messages: {
      noControl:
        'This <Field> has no input, so only its label shows. Give it a type (type="email"), a control prop (textarea, select, checkbox, switch, {{radioGroup}}) or put the control inside: <Field label="Email"><Input /></Field>.',
    },
  },
  create(context) {
    return forElements(context, ({ opening, element, name, info }) => {
      if (name !== "Field" || hasSpread(opening) || has(opening, "children")) return;
      if (CONTROL_PROPS.some((p) => has(opening, p)) || hasTextChild(element) || childElements(element).length) return;
      context.report({ node: opening, messageId: "noControl", data: { radioGroup: info.model.newNames ? "radioGroup" : "radiogroup" } });
    });
  },
};
