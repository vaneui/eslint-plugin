import { attrName, attributes, classTokens, currentName, defaultsOf, docs, forElements, has, hasSpread, isTrue, parseClass, removeAttribute } from "./util.js";

// Props that a Select or a sectioned Input puts on its wrapper. Mirrors WRAPPER_PROP_KEYS in the library.
const WRAPPER_PROPS = new Set([
  "wFull", "wFit", "wAuto", "wScreen",
  "mobileWFull", "tabletWFull", "laptopWFull", "desktopWFull",
  "mobileHide", "tabletHide", "laptopHide", "desktopHide",
  "mobileShow", "tabletShow", "laptopShow", "desktopShow",
  "noShrink",
  "alignSelfAuto", "alignSelfStart", "alignSelfEnd", "alignSelfCenter", "alignSelfStretch", "alignSelfBaseline",
]);

// Before @vaneui/ui 1.11.0 these went to the field inside, so the class was not the same as the prop.
const WRAPPER_FLEX_PROPS = new Set(["flex1", "flexAuto", "flexNone"]);

/**
 * @param {string} prop
 * @param {string} version
 */
export function onFieldWrapper(prop, version) {
  if (WRAPPER_PROPS.has(prop)) return true;
  if (!WRAPPER_FLEX_PROPS.has(prop)) return false;
  const [major = 0, minor = 0] = version.split(".").map((n) => parseInt(n, 10) || 0);
  return major > 1 || (major === 1 && minor >= 11);
}

// What puts something inside an Input, under the new and the old names.
const SECTION_PROPS = ["prefix", "suffix", "startSection", "endSection"];

/**
 * Whether the component renders its className on a wrapper around the field.
 * @param {string} name
 * @param {import("estree-jsx").JSXOpeningElement} opening
 */
const wrapped = (name, opening) =>
  name === "Select" || (name === "Input" && (SECTION_PROPS.some((p) => has(opening, p)) || hasSpread(opening)));

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "suggestion",
    fixable: "code",
    docs: { description: "Use the VaneUI prop instead of a Tailwind class it emits, and drop classes the component already adds", url: docs("prefer-prop") },
    schema: [],
    messages: {
      useProp: 'Replace the "{{cls}}" class with the {{prop}} prop: <{{name}} {{prop}}>.',
      isDefault: 'Remove the "{{cls}}" class: <{{name}}> already does this by default ({{prop}}).',
      alreadySet: 'Remove the "{{cls}}" class: the {{prop}} prop on this <{{name}}> already does the same.',
      builtIn: 'Remove the "{{cls}}" class: <{{name}}> always adds it, so it changes nothing.',
    },
  },
  create(context) {
    return forElements(context, ({ opening, element, name, comp, info }) => {
      const { attr, tokens, static: isStatic } = classTokens(opening);
      if (!attr || !tokens.length) return;
      const props = attributes(opening);
      // A renamed prop is one prop, whichever name it is written with.
      const written = new Map(props.map((a) => [currentName(comp, attrName(a)), attrName(a)]));
      const present = new Set(written.keys());
      const set = new Set(props.filter(isTrue).map((a) => currentName(comp, attrName(a))));
      const isDefault = defaultsOf(context, comp, info, element);

      const onWrapper = wrapped(name, opening);
      // In "hidden dark:block" the plain class belongs to the variant next to it.
      /** @type {Set<string | undefined>} */
      const paired = new Set();
      for (const t of tokens) {
        if (!t.includes(":") || comp.classes.has(t)) continue;
        const base = /** @type {string} */ (t.split(":").pop()).replace(/^!/, "");
        const prop = comp.classes.get(base);
        if (prop) paired.add(comp.categories.get(prop));
      }

      /** @type {{ cls: string, prop: string, messageId: string, fixable: boolean }[]} */
      const found = [];
      for (const cls of new Set(tokens)) {
        // No fix for `!rounded-none`: the important mark may guard against something else.
        const { plain, important } = parseClass(cls);
        const fixable = isStatic && !important;
        const prop = comp.classes.get(plain);
        if (!prop) {
          // A class the component renders whatever its props (mx-auto on a Container).
          if (comp.builtIn.has(plain) && !onWrapper) found.push({ cls, prop: "", messageId: "builtIn", fixable });
          continue;
        }
        const category = comp.categories.get(prop);
        if (paired.has(category)) continue;
        // On a wrapped field the class styles the wrapper, and only some props go there.
        if (onWrapper && !onFieldWrapper(prop, info.model.version)) continue;
        // No fix: the class may override the other prop of its category on purpose.
        const rival = [...present].some((p) => p !== prop && comp.categories.get(p) === category);
        const messageId = set.has(prop) ? "alreadySet" : isDefault(prop) && !rival && !present.has(prop) ? "isDefault" : "useProp";
        // The field's default width is the field's, not the wrapper's.
        if (onWrapper && messageId === "isDefault") continue;
        found.push({ cls, prop, messageId, fixable: fixable && !rival && (set.has(prop) || !present.has(prop)) });
      }
      if (!found.length) return;

      // One fix for every class that can move, because --fix applies one fix per pass.
      const moving = found.filter((f) => f.fixable);
      const quote = attr.value?.type === "Literal" && typeof attr.value.raw === "string" ? attr.value.raw[0] : '"';
      const rest = tokens.filter((t) => !moving.some((f) => f.cls === t));
      const add = [...new Set(moving.filter((f) => f.messageId === "useProp").map((f) => f.prop))];
      const safe = !rest.some((t) => t.includes(quote));
      /** @type {import("eslint").Rule.ReportFixer} */
      const fix = (fixer) => {
        const classAttr = rest.length ? `className=${quote}${rest.join(" ")}${quote}` : "";
        const text = [...add, classAttr].filter(Boolean).join(" ");
        return text ? fixer.replaceText(attr, text) : removeAttribute(context, attr)(fixer);
      };
      for (const f of found) {
        context.report({ node: attr, messageId: f.messageId, data: { cls: f.cls, prop: written.get(f.prop) ?? f.prop, name }, fix: f.fixable && safe ? fix : null });
      }
    });
  },
};
