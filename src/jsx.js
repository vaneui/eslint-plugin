// JSX helpers shared by the rules. Plain ESTree, so the rules run on any parser ESLint or
// Oxlint uses for JSX and TSX, with no type information.

import { modelFor } from "./model.js";

/**
 * @typedef {import("eslint").Rule.RuleContext} Context
 * @typedef {import("eslint").Rule.Node} Node
 * @typedef {import("estree-jsx").JSXOpeningElement} Opening
 * @typedef {import("estree-jsx").JSXElement} Element
 * @typedef {import("estree-jsx").JSXAttribute} Attribute
 * @typedef {import("./model.js").Model} Model
 * @typedef {import("./model.js").ComponentModel} ComponentModel
 */

/**
 * @typedef {object} Settings
 * @property {string[]} [importSources] Modules whose exports are VaneUI components. The library
 *   and its per-component entries are always included; add a package that re-exports them.
 * @property {Record<string, unknown>} [themeDefaults] The app's ThemeProvider `themeDefaults`, so
 *   a prop that turns a theme default back on is not reported as a repeated default.
 */

/**
 * @typedef {object} FileInfo
 * @property {Model} model
 * @property {Map<string, string>} names Local JSX name -> VaneUI component name.
 * @property {Settings} settings
 */

/** @type {WeakMap<object, FileInfo | null>} */
const fileCache = new WeakMap();

/**
 * @param {Context} context
 * @returns {Settings}
 */
export function settingsOf(context) {
  const s = /** @type {any} */ (context.settings ?? {}).vaneui;
  return s && typeof s === "object" ? s : {};
}

/**
 * VaneUI imports of the file and the model for it, or null when the file imports nothing
 * from VaneUI. `import { Button as B }` maps `B` to Button; `import * as V` maps `V.Button`.
 * @param {Context} context
 * @returns {FileInfo | null}
 */
export function fileInfo(context) {
  const ast = context.sourceCode.ast;
  const cached = fileCache.get(ast);
  if (cached !== undefined) return cached;
  const settings = settingsOf(context);
  const sources = new Set(settings.importSources ?? []);
  /** @param {unknown} s */
  const isVane = (s) => typeof s === "string" && (/^@vaneui\/ui(\/[\w-]+)?$/.test(s) || sources.has(s));
  /** @type {Map<string, string>} */
  const names = new Map();
  for (const st of ast.body) {
    if (st.type !== "ImportDeclaration" || !isVane(st.source.value) || /** @type {any} */ (st).importKind === "type") continue;
    for (const spec of st.specifiers) {
      if (spec.type === "ImportSpecifier" && /** @type {any} */ (spec).importKind !== "type") {
        const imported = spec.imported.type === "Identifier" ? spec.imported.name : String(spec.imported.value);
        names.set(spec.local.name, imported);
      } else if (spec.type === "ImportNamespaceSpecifier") names.set(`${spec.local.name}.*`, "*");
    }
  }
  const info = names.size
    ? { model: modelFor(context.physicalFilename ?? context.filename ?? context.cwd ?? process.cwd()), names, settings }
    : null;
  fileCache.set(ast, info);
  return info;
}

/**
 * The element's name as written: `Button`, `V.Button`, `div`.
 * @param {Opening} opening
 * @returns {string}
 */
export function tagName(opening) {
  const n = opening.name;
  if (n.type === "JSXIdentifier") return n.name;
  if (n.type === "JSXMemberExpression") {
    /** @type {string[]} */
    const parts = [];
    /** @type {any} */
    let cur = n;
    while (cur.type === "JSXMemberExpression") {
      parts.unshift(cur.property.name);
      cur = cur.object;
    }
    parts.unshift(cur.name);
    return parts.join(".");
  }
  return `${n.namespace.name}:${n.name.name}`;
}

/**
 * The VaneUI component an opening element renders, if any.
 * @param {FileInfo} info
 * @param {Opening} opening
 * @returns {string | undefined}
 */
export function componentOf(info, opening) {
  const name = tagName(opening);
  const direct = info.names.get(name);
  if (direct) return direct;
  const dot = name.indexOf(".");
  if (dot > 0 && info.names.get(`${name.slice(0, dot)}.*`)) return name.slice(dot + 1);
  return undefined;
}

/**
 * @param {Opening} opening
 * @returns {Attribute[]}
 */
export const attributes = (opening) => /** @type {Attribute[]} */ (opening.attributes.filter((a) => a.type === "JSXAttribute"));

/**
 * @param {Attribute} a
 * @returns {string}
 */
export const attrName = (a) => (a.name.type === "JSXIdentifier" ? a.name.name : `${a.name.namespace.name}:${a.name.name.name}`);

/**
 * @param {Opening} opening
 * @param {string} name
 * @returns {Attribute | undefined}
 */
export const attribute = (opening, name) => attributes(opening).find((a) => attrName(a) === name);

/**
 * True when the attribute is present and not `={false}`, `={null}` or `={undefined}`.
 * @param {Opening} opening
 * @param {string} name
 */
export function has(opening, name) {
  const a = attribute(opening, name);
  if (!a) return false;
  const v = a.value;
  if (v?.type === "JSXExpressionContainer") {
    const e = v.expression;
    if (e.type === "Literal" && (e.value === false || e.value === null)) return false;
    if (e.type === "Identifier" && e.name === "undefined") return false;
  }
  return true;
}

/**
 * True for a bare boolean prop (`<Button filled>`) or `={true}`: the props the rules can
 * reason about. A prop with any other value (`filled={isOn}`) can be either.
 * @param {Attribute} a
 */
export function isTrue(a) {
  if (!a.value) return true;
  return a.value.type === "JSXExpressionContainer" && a.value.expression.type === "Literal" && a.value.expression.value === true;
}

/**
 * The string value of an attribute written as `x="..."` or `x={"..."}`.
 * @param {Attribute | undefined} a
 * @returns {string | undefined}
 */
export function stringValue(a) {
  const v = a?.value;
  if (!v) return undefined;
  if (v.type === "Literal" && typeof v.value === "string") return v.value;
  if (v.type === "JSXExpressionContainer") {
    const e = v.expression;
    if (e.type === "Literal" && typeof e.value === "string") return e.value;
    if (e.type === "TemplateLiteral" && e.expressions.length === 0) return e.quasis[0].value.cooked ?? undefined;
  }
  return undefined;
}

/**
 * The attribute that says which element a component renders: `as`, or `tag`, its old name. `as`
 * wins, and only a library that knows it reads it.
 * @param {FileInfo} info
 * @param {Opening} opening
 * @returns {Attribute | undefined}
 */
export const elementAttribute = (info, opening) => (info.model.newNames && has(opening, "as") ? attribute(opening, "as") : attribute(opening, "tag"));

/**
 * The name to suggest for that attribute: the new one when the library knows it.
 * @param {FileInfo} info
 */
export const elementProp = (info) => (info.model.newNames ? "as" : "tag");

/** @param {Opening} opening */
export const hasSpread = (opening) => opening.attributes.some((a) => a.type === "JSXSpreadAttribute");

/**
 * The class tokens of `className`, and whether its value is one static string (only then
 * can a fix rewrite it). Strings inside `cn(...)`, `clsx(...)`, ternaries and template
 * literals are read too, but are not fixable.
 * @param {Opening} opening
 * @returns {{ attr: Attribute | undefined, tokens: string[], static: boolean }}
 */
export function classTokens(opening) {
  const attr = attribute(opening, "className");
  if (!attr?.value) return { attr, tokens: [], static: false };
  const whole = stringValue(attr);
  if (whole !== undefined) return { attr, tokens: split(whole), static: true };
  /** @type {string[]} */
  const tokens = [];
  /** @param {any} node */
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.type === "Literal" && typeof node.value === "string") tokens.push(...split(node.value));
    else if (node.type === "TemplateElement") tokens.push(...split(node.value.cooked ?? ""));
    else {
      for (const [key, child] of Object.entries(node)) {
        if (key === "parent" || key === "loc" || key === "range") continue;
        if (Array.isArray(child)) child.forEach(visit);
        else if (child && typeof child === "object" && typeof child.type === "string") visit(child);
      }
    }
  };
  visit(attr.value);
  return { attr, tokens, static: false };
}

/** @param {string} s */
const split = (s) => s.split(/\s+/).filter(Boolean);

/**
 * A class split into its variants (`md`, `group-hover`) and the utility, with the important
 * mark (`!p-4`, `md:p-4!`) taken off. Variants with brackets (`[&_svg]:`, `data-[x]:`) are left
 * in the utility, so the class matches nothing.
 * @param {string} cls
 * @returns {{ variants: string[], plain: string, important: boolean }}
 */
export function parseClass(cls) {
  const m = /^((?:[^:[\]()]+:)*)(!?)([^!]*?)(!?)$/.exec(cls);
  if (!m || (m[2] && m[4])) return { variants: [], plain: cls, important: false };
  const variants = m[1] ? m[1].slice(0, -1).split(":") : [];
  return { variants, plain: m[1] + m[3], important: !!(m[2] || m[4]) };
}

/**
 * Whether a variant applies the class because of another element's state: a parent or sibling
 * (`group-hover`, `peer-checked`, `in-focus`). No prop can say that.
 * @param {string[]} variants
 */
export const otherElement = (variants) => variants.some((v) => /^(?:group|peer|in)-/.test(v));

/**
 * JSX elements that enclose a node, innermost first, through expression containers,
 * `.map()` callbacks and conditionals inside the JSX tree.
 * @param {any} node
 * @returns {Element[]}
 */
export function enclosingElements(node) {
  /** @type {Element[]} */
  const out = [];
  let cur = node.parent;
  while (cur) {
    if (cur.type === "JSXElement") out.push(cur);
    cur = cur.parent;
  }
  return out;
}

/**
 * Child elements of an element, through fragments, expression containers, `.map()` and
 * conditionals, but not into the children's own children.
 * @param {Element} el
 * @returns {Element[]}
 */
export function childElements(el) {
  /** @type {Element[]} */
  const out = [];
  /** @param {any} node */
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.type === "JSXElement") {
      out.push(node);
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (key === "parent" || key === "loc" || key === "range") continue;
      if (Array.isArray(child)) child.forEach(visit);
      else if (child && typeof child === "object" && typeof child.type === "string") visit(child);
    }
  };
  el.children.forEach(visit);
  return out;
}

/**
 * True when the element has text of its own (not only whitespace) or an expression child.
 * @param {Element} el
 */
export const hasTextChild = (el) =>
  el.children.some((c) => (c.type === "JSXText" && c.value.trim() !== "") || (c.type === "JSXExpressionContainer" && c.expression.type !== "JSXEmptyExpression"));

/**
 * Creates a rule body that runs `check` on every element that renders a VaneUI component
 * the model knows, and `other` (if given) on every other element of a file that imports
 * VaneUI.
 * @param {Context} context
 * @param {(el: { opening: Opening, element: Element, name: string, comp: ComponentModel, info: FileInfo }) => void} check
 * @param {(el: { opening: Opening, element: Element, tag: string, info: FileInfo }) => void} [other]
 * @returns {import("eslint").Rule.RuleListener}
 */
export function forElements(context, check, other) {
  return {
    /** @param {any} element */
    JSXElement(element) {
      const info = fileInfo(context);
      if (!info) return;
      const opening = element.openingElement;
      const name = componentOf(info, opening);
      const comp = name ? info.model.components.get(name) : undefined;
      if (name && comp) check({ opening, element, name, comp, info });
      else if (!name && other) other({ opening, element, tag: tagName(opening), info });
    },
  };
}
