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
      color:
        'The "{{cls}}" class sets a color by hand, so <{{name}}> ignores the theme and dark mode. Use an appearance prop (accent, success, danger, warning, info...) with filled, outline or ghost, e.g. <{{name}} danger filled>.',
      fontSize:
        'The "{{cls}}" class sets the font size by hand, so the padding, gap and corners of <{{name}}> no longer match the text. Use a size prop instead (xs, sm, md, lg or xl), e.g. <{{name}} lg>.',
      gap: 'The "{{cls}}" class sets the gap by hand, so it no longer follows the size of <{{name}}>. Use a size prop, gapXs to gapXl for a fixed gap, or noGap.',
      padding:
        'The "{{cls}}" class sets the padding by hand, so it no longer follows the size of <{{name}}>. Use a size prop, paddingX or paddingY for one direction, or noPadding.',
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
