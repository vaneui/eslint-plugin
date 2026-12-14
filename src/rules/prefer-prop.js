import { attrName, attributes, classTokens, defaultsOf, docs, forElements, isTrue, removeAttribute } from "./util.js";

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "suggestion",
    fixable: "code",
    docs: { description: "Use the VaneUI prop instead of a Tailwind class it emits", url: docs("prefer-prop") },
    schema: [],
    messages: {
      useProp: 'Replace the "{{cls}}" class with the {{prop}} prop: <{{name}} {{prop}}>.',
      isDefault: 'Remove the "{{cls}}" class: <{{name}}> already does this by default ({{prop}}).',
      alreadySet: 'Remove the "{{cls}}" class: the {{prop}} prop on this <{{name}}> already does the same.',
    },
  },
  create(context) {
    return forElements(context, ({ opening, name, comp, info }) => {
      const { attr, tokens, static: isStatic } = classTokens(opening);
      if (!attr || !tokens.length) return;
      const props = attributes(opening);
      const set = new Set(props.filter(isTrue).map(attrName));
      const present = new Set(props.map(attrName));
      const defaults = defaultsOf(comp, info);

      /** @type {{ cls: string, prop: string, messageId: string, fixable: boolean }[]} */
      const found = [];
      for (const cls of new Set(tokens)) {
        const prop = comp.classes.get(cls);
        if (!prop) continue;
        const category = comp.categories.get(prop);
        // Another prop of the category is set: the class may override it on purpose, and the
        // prop would conflict with it, so this one is reported without a fix.
        const rival = [...present].some((p) => p !== prop && comp.categories.get(p) === category);
        const messageId = set.has(prop) ? "alreadySet" : defaults.has(prop) && !rival && !present.has(prop) ? "isDefault" : "useProp";
        found.push({ cls, prop, messageId, fixable: isStatic && !rival && (set.has(prop) || !present.has(prop)) });
      }
      if (!found.length) return;

      // One fix for every class that can move, so a single pass of --fix (or one quick fix in
      // the editor) converts the whole className.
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
        context.report({ node: attr, messageId: f.messageId, data: { cls: f.cls, prop: f.prop, name }, fix: f.fixable && safe ? fix : null });
      }
    });
  },
};
