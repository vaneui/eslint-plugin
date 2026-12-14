import { MULTI_VALUE_CATEGORIES } from "../model.js";
import { attrName, attributes, categoryLabel, docs, forElements, isTrue, removeAttribute } from "./util.js";

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: { description: "Only one prop per category (size, appearance, variant, padding...): the others are ignored", url: docs("no-conflicting-props") },
    hasSuggestions: true,
    schema: [],
    messages: {
      usePadding: "Replace paddingX paddingY with padding.",
      conflict:
        "<{{name}} {{list}}>: only {{winner}} applies. A component takes one {{label}}, so the others are ignored whatever their order. Keep only the one you want.",
      paddingXY:
        "<{{name}} paddingX paddingY>: only paddingX applies, so there is no padding at the top and bottom. Use padding to pad all four sides.",
      reset: "<{{name}} {{list}}>: {{reset}} removes the {{label}} on every side, so {{sides}} has no effect. Keep one or the other.",
    },
  },
  create(context) {
    return forElements(context, ({ opening, name, comp, info }) => {
      /** @type {Map<string, import("estree-jsx").JSXAttribute[]>} */
      const byCategory = new Map();
      for (const attr of attributes(opening)) {
        const category = comp.categories.get(attrName(attr));
        if (!category || !isTrue(attr)) continue;
        byCategory.set(category, [...(byCategory.get(category) ?? []), attr]);
      }
      for (const [category, attrs] of byCategory) {
        if (attrs.length < 2) continue;
        const props = attrs.map(attrName);
        const list = props.join(" ");
        if (MULTI_VALUE_CATEGORIES.has(category)) {
          const reset = props.find((p) => /^no[A-Z]/.test(p));
          const sides = props.filter((p) => p !== reset).join(" ");
          if (reset) context.report({ node: attrs[attrs.length - 1], messageId: "reset", data: { name, list, reset, sides, label: categoryLabel(category) } });
          continue;
        }
        const order = info.model.keys[category] ?? [];
        const winner = [...props].sort((a, b) => order.indexOf(a) - order.indexOf(b))[0];
        const pair = new Set(props);
        const messageId = category === "padding" && pair.size === 2 && pair.has("paddingX") && pair.has("paddingY") ? "paddingXY" : "conflict";
        context.report({
          node: attrs[attrs.length - 1],
          messageId,
          data: { name, list, winner, label: categoryLabel(category) },
          suggest:
            messageId === "paddingXY"
              ? [{ messageId: "usePadding", fix: (fixer) => [fixer.replaceText(attrs[0], "padding"), /** @type {import("eslint").Rule.Fix} */ (removeAttribute(context, attrs[1])(fixer))] }]
              : [],
        });
      }
    });
  },
};
