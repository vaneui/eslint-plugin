import { classTokens, docs, forElements } from "./util.js";

// Color utilities: the component's appearance sets its text, background and border.
const COLOR =
  /^(?:[a-z0-9-]+:)*(?:bg|text|border|ring|outline|fill|stroke|from|to|via|divide|decoration|accent|caret|shadow)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone|mauve|olive|mist|taupe|white|black)(?:-\d{2,3})?(?:\/\d+)?$|^(?:[a-z0-9-]+:)*(?:bg|text|border)-\[#[0-9a-fA-F]{3,8}\]$/;
// Font sizes: the size prop sets them, with padding, gap and radius to match.
const FONT_SIZE = /^text-(?:xs|sm|base|lg|xl|[2-9]xl)$|^text-\[\d/;
const GAP = /^gap-(?:\d|\[|px$)/;
const PADDING = /^p-(?:\d|\[|px$)/;

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "suggestion",
    docs: { description: "No Tailwind colors, font sizes, gap or padding on VaneUI components: props set them", url: docs("no-theme-classes") },
    schema: [],
    messages: {
      color: '"{{cls}}" in className: use an appearance prop on <{{name}}> (primary, secondary, accent, success, danger, warning, info) and a variant (filled, outline, ghost).',
      fontSize: '"{{cls}}" in className: use a size prop on <{{name}}> (xs, sm, md, lg, xl), which also scales its padding, gap and radius.',
      gap: '"{{cls}}" in className: the gap of <{{name}}> follows its size prop; use gapXs to gapXl for a fixed step, or noGap.',
      padding: '"{{cls}}" in className: the padding of <{{name}}> follows its size prop; use padding, paddingX or paddingY with a size, or noPadding.',
    },
  },
  create(context) {
    return forElements(context, ({ opening, name, comp }) => {
      const { attr, tokens } = classTokens(opening);
      if (!attr) return;
      const seen = new Set();
      for (const cls of tokens) {
        // prefer-prop covers classes that one prop emits.
        if (comp.classes.has(cls)) continue;
        const messageId = COLOR.test(cls)
          ? "color"
          : FONT_SIZE.test(cls)
            ? "fontSize"
            : GAP.test(cls) && comp.categories.has("gap")
              ? "gap"
              : PADDING.test(cls) && comp.categories.has("padding")
                ? "padding"
                : undefined;
        if (!messageId || seen.has(messageId)) continue;
        seen.add(messageId);
        context.report({ node: attr, messageId, data: { cls, name } });
      }
    });
  },
};
