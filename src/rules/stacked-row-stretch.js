import { childElements, classTokens, componentOf, currentName, docs, forElements, has } from "./util.js";

const STACK_PROPS = ["mobileStack", "tabletStack", "laptopStack", "desktopStack"];
const ALIGN_PROPS = ["itemsStretch", "itemsStart", "itemsEnd", "itemsBaseline"];
// Without the components that are full width by default (Field, Input, Table, Alert).
const FILL = new Set(["Card", "Stack", "Col", "Section", "Grid2", "Grid3", "Grid4", "Grid5", "Grid6", "Field", "Input", "Textarea", "Select", "Table", "Alert"]);
// laptopWFull acts below 1280px, so it covers 1024 and 768 too.
/** @type {Record<string, string[]>} */
const COVERS = {
  mobileStack: ["mobileWFull", "tabletWFull", "laptopWFull", "desktopWFull"],
  tabletStack: ["tabletWFull", "laptopWFull", "desktopWFull"],
  laptopStack: ["laptopWFull", "desktopWFull"],
  desktopStack: ["desktopWFull", "laptopWFull"],
};

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "suggestion",
    docs: { description: "A Row that stacks on small screens should stretch its cards, or they shrink and center", url: docs("stacked-row-stretch") },
    schema: [],
    messages: {
      shrinks:
        "When this <Row {{stack}}> turns into a column, its <{{child}}> children shrink to the width of their content and sit in the middle. Add itemsStretch to the Row so they fill the width, or {{wfull}} to each child.",
    },
  },
  create(context) {
    return forElements(context, ({ opening, element, name, comp, info }) => {
      if (name !== "Row") return;
      const stack = STACK_PROPS.find((p) => has(opening, p));
      if (!stack || ALIGN_PROPS.some((p) => has(opening, p))) return;
      if (classTokens(opening).tokens.some((t) => /(?:^|:)items-/.test(t))) return;
      const covers = COVERS[stack];
      const shrink = childElements(element).filter((k) => {
        const child = componentOf(info, k.openingElement);
        if (!child || !FILL.has(child)) return false;
        if (info.model.components.get(child)?.defaults.has("wFull")) return false;
        if (has(k.openingElement, "wFull") || covers.some((p) => has(k.openingElement, p))) return false;
        return !classTokens(k.openingElement).tokens.includes("w-full");
      });
      if (!shrink.length) return;
      context.report({
        node: opening,
        messageId: "shrinks",
        data: { stack, child: componentOf(info, shrink[0].openingElement) ?? "", wfull: currentName(comp, covers[0]) },
      });
    });
  },
};
