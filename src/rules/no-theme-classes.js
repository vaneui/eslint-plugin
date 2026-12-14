import { classTokens, docs, forElements } from "./util.js";

// Color utilities: the component's appearance sets its text, background and border. That covers
// the library's own color variables written by hand (bg-(--color-bg-tertiary)): the class keeps
// one color, while the appearance picks the matching text, border, hover and dark colors.
const COLOR_UTILITY = "(?:bg|text|border(?:-[tblrxyse])?|ring|outline|fill|stroke|from|to|via|divide|decoration|accent|caret|shadow)";
const COLOR = new RegExp(
  `^(?:[a-z0-9-]+:)*${COLOR_UTILITY}-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone|mauve|olive|mist|taupe|white|black)(?:-\\d{2,3})?(?:\\/\\d+)?$` +
    `|^(?:[a-z0-9-]+:)*(?:bg|text|border)-\\[#[0-9a-fA-F]{3,8}\\]$` +
    `|^(?:[a-z0-9-]+:)*${COLOR_UTILITY}-(?:\\((?:color:)?--color-[a-z0-9-]+\\)|\\[(?:color:)?var\\(--color-[a-z0-9-]+\\)\\])(?:\\/\\d+)?$`,
);
// Font sizes: the size prop sets them, with padding, gap and radius to match.
const FONT_SIZE = /^text-(?:xs|sm|base|lg|xl|[2-9]xl)$|^text-\[\d/;
// Gap and padding values; a zero (p-0) only resets the browser's own spacing, such as a list's indent.
const GAP = /^gap-(?:[1-9]|0\.|\[|px$)/;
const PADDING = /^p-(?:[1-9]|0\.|\[|px$)/;
// Corners on every side: the shape props set them from the size (rounded-full and rounded-none
// are the pill and sharp props, which prefer-prop suggests).
const RADIUS = /^rounded(?:-(?:xs|sm|md|lg|xl|[2-4]xl|\[[^\]]+\]|\([^)]+\)))?$/;
// A border on a side, in the current color: the border props draw it in the theme's color.
/** @type {Record<string, string>} */
const BORDER_PROPS = {
  border: "border",
  "border-t": "borderT",
  "border-b": "borderB",
  "border-l": "borderL",
  "border-r": "borderR",
  "border-x": "borderX",
  "border-y": "borderY",
  "border-s": "borderStart",
  "border-e": "borderEnd",
};
// Components whose size sets the font size in the stylesheet rather than through a class.
const TEXT_BY_CSS = new Set(["Alert", "Tooltip"]);

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "suggestion",
    docs: { description: "No Tailwind colors, font sizes, gap, padding, corners or borders on VaneUI components: props set them", url: docs("no-theme-classes") },
    schema: [],
    messages: {
      color:
        'The "{{cls}}" class sets a color by hand, so <{{name}}> ignores the theme and dark mode. Use an appearance prop (accent, success, danger, warning, info...) with filled, outline or ghost, e.g. <{{name}} danger filled>.',
      fontSize:
        'The "{{cls}}" class sets the font size by hand, so the padding, gap and corners of <{{name}}> no longer match the text. Use a size prop instead (xs, sm, md, lg or xl), e.g. <{{name}} lg>.',
      gap: 'The "{{cls}}" class sets the gap by hand, so it no longer follows the size of <{{name}}>. Use a size prop, gapXs to gapXl for a fixed gap, or noGap.',
      padding:
        'The "{{cls}}" class sets the padding by hand, so it no longer follows the size of <{{name}}>. Use a size prop, paddingX or paddingY for one direction, or noPadding.',
      addPadding:
        'The "{{cls}}" class pads <{{name}}> by hand, so the padding does not follow its size. Use the padding prop, which grows from xs to xl, or paddingX or paddingY for one direction: <{{name}} padding>.',
      radius:
        'The "{{cls}}" class sets the corners of <{{name}}> by hand, so they no longer follow its size or the theme. Use a shape prop instead: rounded, pill or sharp, or none for the default.',
      border:
        'The "{{cls}}" class draws a border by hand, so its color ignores the theme and dark mode. Use the {{prop}} prop instead: <{{name}} {{prop}}>, which takes its color from the appearance.',
    },
  },
  create(context) {
    return forElements(context, ({ opening, name, comp }) => {
      const { attr, tokens } = classTokens(opening);
      if (!attr) return;
      // A component without appearance props (Overlay, Skeleton) takes its color from a class,
      // and the size of a layout box sets its gap and padding, not its text.
      const categories = [...comp.categories.values()];
      const hasAppearance = categories.includes("appearance");
      const hasShape = categories.includes("shape");
      const sizesText = comp.sizesText || TEXT_BY_CSS.has(name);
      const seen = new Set();
      for (const cls of tokens) {
        // prefer-prop covers classes that one prop emits.
        if (comp.classes.has(cls) || comp.builtIn.has(cls)) continue;
        const borderProp = BORDER_PROPS[cls];
        if (borderProp && comp.categories.has(borderProp)) {
          if (!seen.has("border")) context.report({ node: attr, messageId: "border", data: { cls, name, prop: borderProp } });
          seen.add("border");
          continue;
        }
        if (RADIUS.test(cls) && hasShape) {
          if (!seen.has("radius")) context.report({ node: attr, messageId: "radius", data: { cls, name } });
          seen.add("radius");
          continue;
        }
        const messageId =
          COLOR.test(cls) && hasAppearance
            ? "color"
            : FONT_SIZE.test(cls) && sizesText
              ? "fontSize"
              : GAP.test(cls) && comp.categories.has("gap")
                ? "gap"
                : PADDING.test(cls) && comp.categories.has("padding")
                  ? comp.defaults.has("noPadding")
                    ? "addPadding"
                    : "padding"
                  : undefined;
        if (!messageId || seen.has(messageId)) continue;
        seen.add(messageId);
        context.report({ node: attr, messageId, data: { cls, name } });
      }
    });
  },
};
