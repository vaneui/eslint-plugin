import { classTokens, docs, elementProp, forElements } from "./util.js";

const LAYOUT_TAGS = new Set(["div", "section", "main", "header", "footer", "nav", "aside", "article", "ul", "ol", "form"]);
// Equal columns that Grid2 to Grid6 express. A grid with a custom template, rows, or no columns at
// all (layers stacked in one cell, centering) is left alone.
const EQUAL_COLUMNS = /^grid-cols-([2-6])$/;
const CUSTOM_GRID = /(?:^|:)grid-(?:rows-|cols-(?![1-6]$))/;

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "suggestion",
    docs: { description: "Use Row, Col, Stack or Grid2-6 instead of a plain element with flex or grid classes", url: docs("prefer-layout-component") },
    schema: [],
    messages: {
      flex: 'This <{{tag}}> builds a flex layout with classes ("{{classes}}"). Use {{use}} instead and set the gap and alignment with props.',
      grid: 'This <{{tag}}> builds a grid with classes ("{{classes}}"). Use <{{grid}}{{tagProp}}> instead: it sets the columns and turns into one column on phones.',
    },
  },
  create(context) {
    return forElements(
      context,
      () => {},
      ({ opening, tag, info }) => {
        if (!LAYOUT_TAGS.has(tag)) return;
        const { tokens } = classTokens(opening);
        const flex = tokens.includes("flex");
        const columns = tokens.map((t) => EQUAL_COLUMNS.exec(t)?.[1]).find(Boolean);
        const grid = tokens.includes("grid") && columns !== undefined && !tokens.some((t) => CUSTOM_GRID.test(t));
        if (!flex && !grid) return;
        const classes = tokens.slice(0, 4).join(" ") + (tokens.length > 4 ? " ..." : "");
        const column = tokens.includes("flex-col");
        const tagProp = tag === "div" ? "" : ` ${elementProp(info)}="${tag}"`;
        const use = column ? `<Col${tagProp}> (or <Stack${tagProp}>, which adds padding)` : `<Row${tagProp}>`;
        context.report({
          node: opening,
          messageId: flex ? "flex" : "grid",
          data: { tag, classes, use, grid: `Grid${columns}`, tagProp },
        });
      },
    );
  },
};
