import { attrName, attributes, defaultsOf, docs, forElements, hasSpread, isTrue, removeAttribute } from "./util.js";

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "suggestion",
    fixable: "code",
    docs: { description: "Do not repeat a prop that is already the component's default", url: docs("no-default-prop") },
    schema: [],
    messages: {
      isDefault: "Remove the {{prop}} prop: it is already the default for <{{name}}>, so it changes nothing.",
    },
  },
  create(context) {
    return forElements(context, ({ opening, name, comp, info }) => {
      // A spread may bring another prop of the same category, which this one overrides.
      if (hasSpread(opening)) return;
      const props = attributes(opening);
      const defaults = defaultsOf(comp, info);
      const repeated = props.filter((attr) => {
        const prop = attrName(attr);
        if (!isTrue(attr) || !defaults.has(prop)) return false;
        const category = comp.categories.get(prop);
        // With another prop of the category set, this is a conflict, not a repeat.
        return !props.some((p) => p !== attr && comp.categories.get(attrName(p)) === category);
      });
      // One fix removes every repeated default, so a single pass of --fix cleans the element.
      /** @type {import("eslint").Rule.ReportFixer} */
      const fix = (fixer) => repeated.map((attr) => /** @type {import("eslint").Rule.Fix} */ (removeAttribute(context, attr)(fixer)));
      for (const attr of repeated) {
        context.report({ node: attr, messageId: "isDefault", data: { prop: attrName(attr), name }, fix });
      }
    });
  },
};
