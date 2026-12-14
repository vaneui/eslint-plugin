import { classTokens, docs, forElements } from "./util.js";

const LAYOUT_TAGS = new Set(["div", "section", "main", "header", "footer", "nav", "aside", "article", "ul", "ol", "form"]);
// A grid template that Grid2 to Grid6 cannot express: custom or more than six columns, or rows.
const CUSTOM_GRID = /(?:^|:)grid-(?:rows-|cols-(?![1-6]$))/;

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "suggestion",
    docs: { description: "Use Row, Col, Stack or Grid2-6 instead of a plain element with flex or grid classes", url: docs("prefer-layout-component") },
    schema: [],
    messages: {
      flex: '<{{tag}} className="{{classes}}">: use {{use}}{{tagProp}}, which sets the direction, gap and alignment with props.',
      grid: '<{{tag}} className="{{classes}}">: use Grid2 to Grid6{{tagProp}}, which collapse to one column on phones.',
    },
  },
  create(context) {
    return forElements(
      context,
      () => {},
      ({ opening, tag }) => {
        if (!LAYOUT_TAGS.has(tag)) return;
        const { tokens } = classTokens(opening);
        const flex = tokens.includes("flex");
        const grid = tokens.includes("grid") && !tokens.some((t) => CUSTOM_GRID.test(t));
        if (!flex && !grid) return;
        const classes = tokens.slice(0, 4).join(" ") + (tokens.length > 4 ? " ..." : "");
        const column = tokens.includes("flex-col");
        const tagProp = tag === "div" ? "" : ` with tag="${tag}"`;
        context.report({
          node: opening,
          messageId: flex ? "flex" : "grid",
          data: { tag, classes, use: column ? "Col (or Stack, which adds padding)" : "Row", tagProp },
        });
      },
    );
  },
};
