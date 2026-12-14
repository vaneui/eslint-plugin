import { classTokens, docs, forElements, otherElement, parseClass } from "./util.js";

// Color utilities: the component's appearance sets its text, background and border.
const COLOR_UTILITY = "(?:bg|text|border(?:-[tblrxyse])?|ring|outline|fill|stroke|from|to|via|divide|decoration|accent|caret|shadow)";
const COLOR = new RegExp(
  `^(?:[a-z0-9-]+:)*${COLOR_UTILITY}-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone|mauve|olive|mist|taupe|white|black)(?:-\\d{2,3})?(?:\\/\\d+)?$` +
    `|^(?:[a-z0-9-]+:)*(?:bg|text|border)-\\[#[0-9a-fA-F]{3,8}\\]$`,
);
// A border color, which only matters where the component draws a border.
const BORDER_COLOR = /^(?:[a-z0-9-]+:)*border(?:-[tblrxyse])?-/;
// The library's own color of an appearance written by hand (bg-(--color-bg-tertiary)): the class
// keeps one color, while the appearance prop sets the matching text, border, hover and dark
// colors. Only a background or text class in a variable of its own kind, without opacity: a
// border in such a color, or a tint, has no prop that gives exactly that.
const THEME_COLOR = /^(bg|text)-(?:\((?:color:)?--color-(bg|text)-(filled-)?([a-z]+)\)|\[(?:color:)?var\(--color-(bg|text)-(filled-)?([a-z]+)\)\])$/;
// Font sizes: the size prop sets them, with padding, gap and radius to match.
const FONT_SIZE = /^text-(?:xs|sm|base|lg|xl|[2-9]xl)$|^text-\[\d/;
// Gap and padding values. A zero is the noGap or noPadding prop where the component has a gap or
// padding of its own, and changes nothing elsewhere.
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
      themeColor:
        'The "{{cls}}" class sets one theme color by hand, so the other colors of <{{name}}> (text, border, hover) do not follow it. Use the appearance prop instead: <{{name}} {{props}}>.',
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
        'The "{{cls}}" class draws a border by hand, so its color comes from other classes, not from the appearance of <{{name}}>. Use the {{prop}} prop instead: <{{name}} {{prop}}>.',
      noPadding: 'The "{{cls}}" class removes the padding of <{{name}}> by hand, and the theme can no longer bring it back. Use the noPadding prop instead: <{{name}} noPadding>.',
      noGap: 'The "{{cls}}" class removes the gap of <{{name}}> by hand, and the theme can no longer bring it back. Use the noGap prop instead: <{{name}} noGap>.',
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
      const hasBorder = categories.includes("border");
      const sizesText = comp.sizesText || TEXT_BY_CSS.has(name);
      const ownDefault = (/** @type {string} */ category, /** @type {string} */ off) =>
        !comp.defaults.has(off) && [...comp.defaults].some((p) => comp.categories.get(p) === category);
      // Classes that apply to the element itself, without the important mark (!p-4).
      /** @type {Map<string, string>} */
      const written = new Map();
      for (const token of tokens) {
        const { variants, plain } = parseClass(token);
        if (!otherElement(variants) && !written.has(plain)) written.set(plain, token);
      }
      // A border drawn by a class is reported once: its color class goes with it.
      const borderClass = [...written.keys()].find((c) => BORDER_PROPS[c] && comp.categories.has(BORDER_PROPS[c]));
      const seen = new Set();
      for (const [cls, token] of written) {
        // prefer-prop covers classes that one prop emits.
        if (comp.classes.has(cls) || comp.builtIn.has(cls)) continue;
        if (cls === borderClass) {
          if (!seen.has("border")) context.report({ node: attr, messageId: "border", data: { cls: token, name, prop: BORDER_PROPS[cls] } });
          seen.add("border");
          continue;
        }
        if (RADIUS.test(cls) && hasShape) {
          if (!seen.has("radius")) context.report({ node: attr, messageId: "radius", data: { cls: token, name } });
          seen.add("radius");
          continue;
        }
        const theme = THEME_COLOR.exec(cls);
        if (theme && hasAppearance) {
          const kind = theme[2] ?? theme[5];
          const filled = theme[3] ?? theme[6];
          const appearance = /** @type {string} */ (theme[4] ?? theme[7]);
          // Only a color of an appearance the component takes, in a class of its own kind. On a
          // component whose appearance paints a background too, a text color alone is not it.
          if (kind !== theme[1] || comp.categories.get(appearance) !== "appearance") continue;
          if (kind === "text" && comp.surface) continue;
          if (filled && !comp.categories.has("filled")) continue;
          if (!seen.has("color")) context.report({ node: attr, messageId: "themeColor", data: { cls: token, name, props: filled ? `${appearance} filled` : appearance } });
          seen.add("color");
          continue;
        }
        if (cls === "p-0" || cls === "gap-0") {
          const padding = cls === "p-0";
          if (!ownDefault(padding ? "padding" : "gap", padding ? "noPadding" : "noGap")) continue;
          const messageId = padding ? "noPadding" : "noGap";
          if (!seen.has(messageId)) context.report({ node: attr, messageId, data: { cls: token, name } });
          seen.add(messageId);
          continue;
        }
        // A border color matters only where the component draws a border, and one drawn by a
        // class is reported above.
        const color = COLOR.test(cls) && hasAppearance && !(BORDER_COLOR.test(cls) && (!hasBorder || borderClass));
        const messageId = color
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
        context.report({ node: attr, messageId, data: { cls: token, name } });
      }
    });
  },
};
