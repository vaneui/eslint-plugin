// ThemeProvider defaults. A prop repeats a default only when no ThemeProvider could have changed
// that default for the element. Providers around the element in its own file are applied
// exactly. Every other provider that may wrap the element makes the settings it changes
// uncertain, because which provider wraps a component is decided at runtime. A provider that
// renders `children` (or anything else passed in) may wrap any component; one that wraps only
// elements written in its file reaches the files that file imports. Tests and stories are left
// out. A provider the rules cannot read (`themeOverride`, `theme`, `themeDefaults` built at
// runtime) makes every default uncertain, unless `settings.vaneui.themeDefaults` declares the
// app's defaults; a `themeOverride` that returns the theme unchanged is ignored.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { MULTI_VALUE_CATEGORIES, currentName, currentProps } from "./model.js";
import { componentOf } from "./jsx.js";

/**
 * A `themeDefaults` value as far as the rules can read it: booleans, objects of them, and
 * `unknown` for anything else. An object with a spread or a computed key the rules cannot
 * read is `open`: it may hold any other key.
 * @typedef {{ kind: "bool", value: boolean } | { kind: "object", entries: Map<string, Value>, open: boolean } | { kind: "unknown" }} Value
 */

/**
 * How the rules read one kind of syntax tree: ESTree (the linted file, or another file parsed
 * by ESLint's parser) or the TypeScript compiler's own tree.
 * @typedef {object} Adapter
 * @property {(n: any) => any} unwrap Strips parentheses, `as`, `satisfies` and `!`.
 * @property {(n: any) => "object" | "true" | "false" | "ident" | "member" | "other"} kind
 * @property {(n: any) => { key: string | null, value: any, spread: boolean }[]} props
 * @property {(n: any) => string} name
 * @property {(n: any) => { object: any, property: string | null }} member
 */

/**
 * @typedef {object} Provider
 * @property {any} element The JSX element (only for the linted file, to find its ancestors).
 * @property {any} [defaults] The `themeDefaults` expression.
 * @property {boolean} replace `mergeStrategy="replace"`.
 * @property {boolean} unknown It may change any default: `themeOverride`, `theme`, a spread, a
 *   `mergeStrategy` or `themeDefaults` the rules cannot read.
 * @property {boolean} scoped It wraps only elements written in its own file (and the components
 *   they render): nothing it renders comes from the props of the component around it, such as
 *   `children`. A scoped provider reaches only the files its file imports.
 * @property {boolean} [local] It renders a component or calls a function declared in its own
 *   file, so it may wrap elements written elsewhere in that file. Set for the linted file only.
 */

/**
 * A VaneUI component that hands its size (or more) to the components inside it, such as a Field
 * or a Label around an Input.
 * @typedef {object} Passer
 * @property {string} name The component, as `PASSED_DOWN` names it.
 * @property {any} element The JSX element (only for the linted file).
 * @property {string[]} attrs Its attribute names.
 * @property {string[]} on The attributes that are certainly true (`lg`, `lg={true}`).
 * @property {boolean} spread It has a spread attribute.
 * @property {boolean} scoped As on `Provider`.
 * @property {boolean} [local] As on `Provider`.
 */

/**
 * @typedef {object} FileIndex
 * @property {string} file
 * @property {Adapter} adapter
 * @property {Map<string, any>} consts `const` name -> initializer, for names bound once in the file.
 * @property {Map<string, { source: string, imported: string }>} imports
 * @property {Map<string, { local?: string, node?: any, from?: { source: string, imported: string } }>} exports
 * @property {Provider[]} providers
 * @property {Passer[]} passers
 */

/** @type {Value} */
const UNKNOWN = { kind: "unknown" };
/** @type {Value} */
const EMPTY = { kind: "object", entries: new Map(), open: false };

const CODE_FILE = /\.(?:[cm]?[jt]sx?)$/;
const MAYBE_PROVIDER = /themeDefaults|themeOverride|ThemeProvider/;
const MAYBE_PASSER = /\b(?:Field|Label|RadioGroup|AvatarGroup|SegmentedControl|Accordion)\b/;

/**
 * What a component hands to the VaneUI components inside it through React context: a Field or a
 * Label its size to the form controls, a RadioGroup to its Radios, an AvatarGroup to its Avatars,
 * a SegmentedControl its size, appearance, variant and shape to its segments, an Accordion its
 * size to its items. The child's own prop wins, so a prop there that matches what it would get is
 * the repeat, and one that matches its own default may not be. `mode` says what the parent
 * passes: `resolved` its value whether set on it or its default, `changed` what is set on it or
 * what a ThemeProvider changed, `explicit` only what is set on it.
 * @type {Record<string, { to: string[], categories: string[], mode: "resolved" | "changed" | "explicit" }>}
 */
export const PASSED_DOWN = {
  Field: { to: ["Label", "Input", "Select", "Textarea", "Checkbox", "Switch", "Radio", "RadioGroup", "SegmentedControl"], categories: ["size"], mode: "resolved" },
  Label: { to: ["Input", "Select", "Textarea", "Checkbox", "Switch", "Radio", "RadioGroup", "SegmentedControl"], categories: ["size"], mode: "resolved" },
  RadioGroup: { to: ["Radio"], categories: ["size"], mode: "explicit" },
  AvatarGroup: { to: ["Avatar"], categories: ["size"], mode: "resolved" },
  SegmentedControl: { to: ["SegmentedControlItem"], categories: ["size", "appearance", "variant", "shape"], mode: "changed" },
  Accordion: { to: ["AccordionItem"], categories: ["size"], mode: "changed" },
};
/** Components that take something from a parent in `PASSED_DOWN`. */
const RECEIVERS = new Set(Object.values(PASSED_DOWN).flatMap((p) => p.to));
const SKIP_DIRS = new Set(["node_modules", "dist", "build", "out", "coverage", "storybook-static"]);
const EXTENSIONS = [".tsx", ".ts", ".jsx", ".js", ".mjs", ".cjs", ".mts", ".cts"];
const MAX_FILES = 20000;
const RESCAN_MS = 2000;
// Tests and stories render components on their own: their providers never wrap the app.
const TEST_FILE = /\.(?:test|spec|stories|story)\.[cm]?[jt]sx?$/;
const TEST_DIRS = new Set(["__tests__", "__mocks__"]);
// Module specifiers in `import ... from "x"`, `export ... from "x"`, `import "x"`, `import("x")`
// and `require("x")`. A match in a comment only makes the rules more careful.
const SPECIFIER = /(?:\bfrom|\bimport|\brequire\s*\(|\bimport\s*\()\s*["']([^"'\n]+)["']/g;

/**
 * @param {unknown} s
 * @param {Set<string>} sources
 */
const isVaneSource = (s, sources) => typeof s === "string" && (/^@vaneui\/ui(\/[\w-]+)?$/.test(s) || sources.has(s));

// ---------------------------------------------------------------------------------------------
// ESTree

/** @type {Adapter} */
const estree = {
  unwrap(n) {
    while (n && ["TSAsExpression", "TSSatisfiesExpression", "TSNonNullExpression", "TSTypeAssertion", "ParenthesizedExpression"].includes(n.type)) n = n.expression;
    return n;
  },
  kind(n) {
    if (n.type === "ObjectExpression") return "object";
    if (n.type === "Literal" && n.value === true) return "true";
    if (n.type === "Literal" && n.value === false) return "false";
    if (n.type === "Identifier") return "ident";
    if (n.type === "MemberExpression") return "member";
    return "other";
  },
  props(n) {
    return n.properties.map((/** @type {any} */ p) => {
      if (p.type !== "Property") return { key: null, value: p.argument, spread: p.type === "SpreadElement" };
      if (!p.computed && p.key.type === "Identifier") return { key: p.key.name, value: p.value, spread: false };
      if (p.key.type === "Literal" && (typeof p.key.value === "string" || typeof p.key.value === "number")) return { key: String(p.key.value), value: p.value, spread: false };
      return { key: null, value: p.value, spread: false };
    });
  },
  name: (n) => n.name,
  member(n) {
    if (!n.computed && n.property.type === "Identifier") return { object: n.object, property: n.property.name };
    if (n.property.type === "Literal" && typeof n.property.value === "string") return { object: n.object, property: n.property.value };
    return { object: n.object, property: null };
  },
};

/**
 * Names a binding pattern declares.
 * @param {any} p
 * @param {(name: string) => void} add
 */
function estreeNames(p, add) {
  if (!p) return;
  if (p.type === "Identifier") add(p.name);
  else if (p.type === "ObjectPattern") for (const q of p.properties) estreeNames(q.type === "RestElement" ? q.argument : q.value, add);
  else if (p.type === "ArrayPattern") for (const q of p.elements) estreeNames(q, add);
  else if (p.type === "RestElement") estreeNames(p.argument, add);
  else if (p.type === "AssignmentPattern") estreeNames(p.left, add);
  else if (p.type === "TSParameterProperty") estreeNames(p.parameter, add);
}

/**
 * @param {any} ast
 * @param {string} file
 * @param {Set<string>} sources
 * @returns {FileIndex}
 */
export function indexEstree(ast, file, sources) {
  /** @type {Map<string, number>} */
  const bound = new Map();
  /** @param {string} name */
  const bind = (name) => bound.set(name, (bound.get(name) ?? 0) + 1);
  /** @type {Map<string, any>} */
  const constInit = new Map();
  /** @type {Map<string, any>} */
  const functions = new Map();
  /** @type {FileIndex} */
  const index = { file, adapter: estree, consts: new Map(), imports: new Map(), exports: new Map(), providers: [], passers: [] };
  /** @type {Set<string>} */
  const providerTags = new Set(["ThemeProvider"]);
  /** @type {Map<string, string>} Local name -> the component of a parent in PASSED_DOWN. */
  const passerTags = new Map();
  /** @type {any[]} */
  const openings = [];

  /** @param {any} node */
  const visit = (node) => {
    switch (node.type) {
      case "ImportDeclaration":
        for (const s of node.specifiers) {
          bind(s.local.name);
          const imported = s.type === "ImportDefaultSpecifier" ? "default" : s.type === "ImportNamespaceSpecifier" ? "*" : s.imported.type === "Identifier" ? s.imported.name : String(s.imported.value);
          index.imports.set(s.local.name, { source: node.source.value, imported });
          if (imported === "ThemeProvider" && isVaneSource(node.source.value, sources)) providerTags.add(s.local.name);
          if (PASSED_DOWN[imported] && isVaneSource(node.source.value, sources)) passerTags.set(s.local.name, imported);
        }
        break;
      case "VariableDeclarator":
        estreeNames(node.id, bind);
        if (node.id.type === "Identifier" && node.init && node.parent?.kind === "const") constInit.set(node.id.name, node.init);
        break;
      case "FunctionDeclaration":
      case "FunctionExpression":
      case "ArrowFunctionExpression":
        if (node.id) bind(node.id.name);
        if (node.type === "FunctionDeclaration" && node.id) functions.set(node.id.name, node);
        for (const p of node.params) estreeNames(p, bind);
        break;
      case "ClassDeclaration":
        if (node.id) bind(node.id.name);
        break;
      case "CatchClause":
        estreeNames(node.param, bind);
        break;
      case "ExportNamedDeclaration":
        if (node.declaration?.type === "VariableDeclaration") {
          for (const d of node.declaration.declarations) estreeNames(d.id, (name) => index.exports.set(name, { local: name }));
        }
        for (const s of node.specifiers ?? []) {
          const local = s.local.type === "Identifier" ? s.local.name : String(s.local.value);
          const exported = s.exported.type === "Identifier" ? s.exported.name : String(s.exported.value);
          index.exports.set(exported, node.source ? { from: { source: node.source.value, imported: local } } : { local });
        }
        break;
      case "ExportDefaultDeclaration":
        index.exports.set("default", node.declaration.type === "Identifier" ? { local: node.declaration.name } : { node: node.declaration });
        break;
      case "JSXOpeningElement":
        openings.push(node);
        break;
    }
    for (const [key, child] of Object.entries(node)) {
      if (key === "parent" || key === "loc" || key === "range" || key === "tokens" || key === "comments") continue;
      if (Array.isArray(child)) {
        for (const c of child) if (c && typeof c.type === "string") visit(c);
      } else if (child && typeof child === "object" && typeof child.type === "string") visit(child);
    }
  };
  visit(ast);

  for (const [name, init] of constInit) if (bound.get(name) === 1) index.consts.set(name, init);
  /** @param {any} n */
  const fn = (n) => {
    n = estree.unwrap(n);
    if (n?.type === "Identifier" && bound.get(n.name) === 1) n = estree.unwrap(constInit.get(n.name) ?? functions.get(n.name));
    return n;
  };

  for (const opening of openings) {
    const tag = opening.name.type === "JSXIdentifier" ? opening.name.name : null;
    const isProvider = tag !== null && providerTags.has(tag);
    /** @type {Provider} */
    const p = { element: opening.parent, replace: false, unknown: false, scoped: false };
    let relevant = isProvider;
    for (const a of opening.attributes) {
      if (a.type === "JSXSpreadAttribute") {
        if (isProvider) p.unknown = true;
        continue;
      }
      const name = a.name.type === "JSXIdentifier" ? a.name.name : "";
      const v = a.value;
      const expr = v?.type === "JSXExpressionContainer" ? v.expression : v;
      const absent = expr?.type === "Identifier" && expr.name === "undefined" || expr?.type === "Literal" && expr.value === null;
      if (name === "themeDefaults") {
        relevant = true;
        if (v?.type === "JSXExpressionContainer" && !absent) p.defaults = v.expression;
        else if (!absent) p.unknown = true;
      } else if (name === "themeOverride") {
        relevant = true;
        if (!absent && !estreeIdentity(fn(expr))) p.unknown = true;
      } else if (name === "theme" && isProvider) {
        if (!absent) p.unknown = true;
      } else if (name === "mergeStrategy" && (isProvider || relevant)) {
        const s = expr?.type === "Literal" ? expr.value : expr?.type === "TemplateLiteral" && !expr.expressions.length ? expr.quasis[0].value.cooked : undefined;
        if (s === "replace") p.replace = true;
        else if (s !== "merge" && !absent) p.unknown = true;
      }
    }
    if (relevant) {
      p.scoped = !estreePassesThrough(opening.parent, bound);
      p.local = p.scoped && estreeRendersLocal(opening.parent, index.imports, bound);
      index.providers.push(p);
    }
    const passer = tag !== null ? passerTags.get(tag) : undefined;
    if (passer) {
      const scoped = !estreePassesThrough(opening.parent, bound);
      index.passers.push({
        name: passer,
        element: opening.parent,
        attrs: opening.attributes.filter((/** @type {any} */ a) => a.type === "JSXAttribute" && a.name.type === "JSXIdentifier").map((/** @type {any} */ a) => a.name.name),
        on: opening.attributes
          .filter(
            (/** @type {any} */ a) =>
              a.type === "JSXAttribute" &&
              a.name.type === "JSXIdentifier" &&
              (a.value === null || (a.value.type === "JSXExpressionContainer" && a.value.expression.type === "Literal" && a.value.expression.value === true)),
          )
          .map((/** @type {any} */ a) => a.name.name),
        spread: opening.attributes.some((/** @type {any} */ a) => a.type === "JSXSpreadAttribute"),
        scoped,
        local: scoped && estreeRendersLocal(opening.parent, index.imports, bound),
      });
    }
  }
  return index;
}

/**
 * Whether an element renders a component, or calls a function, declared in its own file: then it
 * may wrap elements written elsewhere in that file.
 * @param {any} element
 * @param {Map<string, unknown>} imports
 * @param {Map<string, number>} bound
 */
function estreeRendersLocal(element, imports, bound) {
  /** @param {any} n */
  const root = (n) => {
    while (n?.type === "JSXMemberExpression" || n?.type === "MemberExpression") n = n.object;
    return n;
  };
  /** @param {any} n @returns {boolean} */
  const visit = (n) => {
    if (n.type === "JSXOpeningElement") {
      const r = root(n.name);
      // <Toolbar /> or <Parts.Row />: a component the file declares (or one the rules cannot place).
      if (r?.type === "JSXIdentifier" && !imports.has(r.name) && (/^[A-Z]/.test(r.name) || n.name.type === "JSXMemberExpression")) return true;
    } else if (n.type === "CallExpression") {
      // renderRows(): a function of the file may return elements written outside this one.
      if (n.callee.type === "Identifier" && bound.has(n.callee.name) && !imports.has(n.callee.name)) return true;
    }
    let hit = false;
    estreeEach(n, (c) => {
      if (!hit && visit(c)) hit = true;
    });
    return hit;
  };
  return visit(element);
}

/**
 * `(theme) => theme`, or a function whose body only returns its first parameter: a
 * `themeOverride` that changes nothing.
 * @param {any} n
 */
function estreeIdentity(n) {
  if (!n || (n.type !== "ArrowFunctionExpression" && n.type !== "FunctionExpression" && n.type !== "FunctionDeclaration")) return false;
  const param = n.params[0];
  if (param?.type !== "Identifier") return false;
  let body = n.body;
  if (body.type === "BlockStatement") {
    if (body.body.length !== 1 || body.body[0].type !== "ReturnStatement") return false;
    body = body.body[0].argument;
  }
  body = estree.unwrap(body);
  return body?.type === "Identifier" && body.name === param.name;
}

const ESTREE_FUNCTION = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);
const ESTREE_SKIP = new Set(["parent", "loc", "range", "tokens", "comments", "typeAnnotation", "returnType", "typeParameters", "typeArguments"]);
// Attributes that never carry elements, so a prop of the component around them cannot pass one in.
const PLAIN_ATTRIBUTE = /^(?:className|style|key|ref|id|href|src|alt|title|role|type|name|value|defaultValue|checked|defaultChecked|disabled|htmlFor|tabIndex|width|height|placeholder|target|rel|lang|dir|aria-.*|data-.*|on[A-Z].*)$/;

/**
 * @param {any} node
 * @param {(child: any) => void} fn
 */
function estreeEach(node, fn) {
  for (const [key, child] of Object.entries(node)) {
    if (ESTREE_SKIP.has(key)) continue;
    if (Array.isArray(child)) {
      for (const c of child) if (c && typeof c.type === "string") fn(c);
    } else if (child && typeof child === "object" && typeof child.type === "string") fn(child);
  }
}

// Globals a provider may read without rendering anything passed in.
const GLOBALS = new Set(["undefined", "NaN", "Infinity", "Math", "JSON", "String", "Number", "Boolean", "Object", "Array", "Date", "Intl", "console", "window", "document", "globalThis"]);

/**
 * Names that may hold something passed in.
 * @typedef {{ has: (name: string) => boolean, add: (name: string) => void }} Names
 */

/**
 * Names bound by the functions around the provider (parameters and locals, outside the
 * provider) and names the file never declares.
 * @param {Set<string>} outer
 * @param {Map<string, number>} bound Every name the file declares.
 * @returns {Names}
 */
function passedIn(outer, bound) {
  return { has: (n) => outer.has(n) || (!bound.has(n) && !GLOBALS.has(n)), add: (n) => outer.add(n) };
}

/**
 * `names` plus more, without changing `names`.
 * @param {Names} names
 * @returns {Names}
 */
function widen(names) {
  /** @type {Set<string>} */
  const more = new Set();
  return { has: (n) => more.has(n) || names.has(n), add: (n) => more.add(n) };
}

/**
 * Whether a provider renders something it did not write itself: `children`, another prop, or a
 * value built from them in the component around it. Such a provider can wrap any component.
 * @param {any} element The provider's JSXElement.
 * @param {Map<string, number>} bound
 */
function estreePassesThrough(element, bound) {
  // Names bound by the functions around the provider (their parameters and locals), outside it.
  /** @type {Set<string>} */
  const outer = new Set();
  /** @param {string} n */
  const add = (n) => outer.add(n);
  for (let cur = element.parent; cur; cur = cur.parent) {
    if (!ESTREE_FUNCTION.has(cur.type)) continue;
    for (const p of cur.params) estreeNames(p, add);
    /** @param {any} n */
    const walk = (n) => {
      if (n === element) return;
      if (n.type === "VariableDeclarator") estreeNames(n.id, add);
      else if ((n.type === "FunctionDeclaration" || n.type === "ClassDeclaration") && n.id) add(n.id.name);
      if (ESTREE_FUNCTION.has(n.type)) for (const p of n.params) estreeNames(p, add);
      estreeEach(n, walk);
    };
    walk(cur.body);
  }

  /** @param {any} n @param {Names} names */
  const refs = (n, names) => {
    let hit = false;
    /** @param {any} x */
    const walk = (x) => {
      if (hit) return;
      if (x.type === "ThisExpression" || (x.type === "Identifier" && names.has(x.name))) {
        hit = true;
        return;
      }
      if (x.type === "JSXElement" || x.type === "JSXFragment") {
        hit = jsx(x, names);
        return;
      }
      if (x.type === "MemberExpression" && !x.computed) return walk(x.object);
      if (x.type === "Property" && !x.computed) return walk(x.value);
      estreeEach(x, walk);
    };
    walk(n);
    return hit;
  };

  /** @param {any} n @param {Names} names @returns {boolean} */
  const leaf = (n, names) => {
    n = estree.unwrap(n);
    if (!n) return false;
    switch (n.type) {
      case "JSXElement":
      case "JSXFragment":
        return jsx(n, names);
      case "JSXEmptyExpression":
      case "Literal":
      case "TemplateLiteral":
      case "BinaryExpression":
      case "UnaryExpression":
      case "UpdateExpression":
      case "ArrowFunctionExpression":
      case "FunctionExpression":
        return false;
      case "ConditionalExpression":
        return leaf(n.consequent, names) || leaf(n.alternate, names);
      case "LogicalExpression":
        return (n.operator !== "&&" && leaf(n.left, names)) || leaf(n.right, names);
      case "ArrayExpression":
        return n.elements.some((/** @type {any} */ e) => e && leaf(e.type === "SpreadElement" ? e.argument : e, names));
      case "SequenceExpression":
        return leaf(n.expressions[n.expressions.length - 1], names);
      case "ChainExpression":
      case "AwaitExpression":
        return leaf(n.expression ?? n.argument, names);
      case "CallExpression": {
        const callee = estree.unwrap(n.callee);
        const cb = n.arguments[0];
        if (callee?.type === "MemberExpression" && !callee.computed && (callee.property.name === "map" || callee.property.name === "flatMap") && cb && ESTREE_FUNCTION.has(cb.type)) {
          // The callback's parameters carry what the list holds.
          const inner = widen(names);
          if (refs(callee.object, names)) for (const p of cb.params) estreeNames(p, inner.add);
          if (cb.body.type !== "BlockStatement") return leaf(cb.body, inner);
          let hit = false;
          /** @param {any} x */
          const returns = (x) => {
            if (hit || (ESTREE_FUNCTION.has(x.type) && x !== cb)) return;
            if (x.type === "ReturnStatement") hit = !!x.argument && leaf(x.argument, inner);
            else if (x.type === "VariableDeclarator" && x.init && refs(x.init, inner)) estreeNames(x.id, (y) => inner.add(y));
            if (!hit) estreeEach(x, returns);
          };
          estreeEach(cb.body, returns);
          return hit;
        }
        return refs(n, names);
      }
      default:
        return refs(n, names);
    }
  };

  /** @param {any} el @param {Names} names @returns {boolean} */
  const jsx = (el, names) => {
    if (el.type === "JSXElement") {
      let tag = el.openingElement.name;
      // <option> and <div> are elements, not names: only a capitalized tag or the root of a.b refers to a value
      const intrinsic = tag.type === "JSXIdentifier" && !/^[A-Z_$]/.test(tag.name);
      while (tag.type === "JSXMemberExpression") tag = tag.object;
      if (!intrinsic && tag.type === "JSXIdentifier" && names.has(tag.name)) return true;
      for (const a of el.openingElement.attributes) {
        if (a.type === "JSXSpreadAttribute") {
          if (refs(a.argument, names)) return true;
          continue;
        }
        const v = a.value;
        if (!v || (a.name.type === "JSXIdentifier" && PLAIN_ATTRIBUTE.test(a.name.name))) continue;
        if (v.type === "JSXExpressionContainer" ? leaf(v.expression, names) : (v.type === "JSXElement" || v.type === "JSXFragment") && jsx(v, names)) return true;
      }
    }
    return children(el, names);
  };

  /** @param {any} el @param {Names} names */
  const children = (el, names) =>
    el.children.some((/** @type {any} */ c) =>
      c.type === "JSXText" ? false : c.type === "JSXExpressionContainer" ? leaf(c.expression, names) : c.type === "JSXSpreadChild" ? true : jsx(c, names),
    );

  return children(element, passedIn(outer, bound));
}

// ---------------------------------------------------------------------------------------------
// TypeScript compiler tree, for other files when ESLint's parser is not at hand (Oxlint)

/**
 * @param {any} ts
 * @returns {Adapter}
 */
function tsAdapter(ts) {
  const K = ts.SyntaxKind;
  const wraps = new Set([K.ParenthesizedExpression, K.AsExpression, K.SatisfiesExpression, K.NonNullExpression, K.TypeAssertionExpression]);
  /** @param {any} n */
  const keyText = (n) => (n.kind === K.Identifier || n.kind === K.StringLiteral || n.kind === K.NumericLiteral || n.kind === K.NoSubstitutionTemplateLiteral ? n.text : null);
  return {
    unwrap(n) {
      while (n && wraps.has(n.kind)) n = n.expression;
      return n;
    },
    kind(n) {
      if (n.kind === K.ObjectLiteralExpression) return "object";
      if (n.kind === K.TrueKeyword) return "true";
      if (n.kind === K.FalseKeyword) return "false";
      if (n.kind === K.Identifier) return "ident";
      if (n.kind === K.PropertyAccessExpression || n.kind === K.ElementAccessExpression) return "member";
      return "other";
    },
    props(n) {
      return n.properties.map((/** @type {any} */ p) => {
        if (p.kind === K.SpreadAssignment) return { key: null, value: p.expression, spread: true };
        if (p.kind === K.ShorthandPropertyAssignment) return { key: p.name.text, value: p.name, spread: false };
        if (p.kind === K.PropertyAssignment) {
          const name = p.name.kind === K.ComputedPropertyName ? keyText(p.name.expression) : keyText(p.name);
          return { key: name, value: p.initializer, spread: false };
        }
        return { key: null, value: null, spread: false };
      });
    },
    name: (n) => n.text,
    member(n) {
      if (n.kind === K.PropertyAccessExpression) return { object: n.expression, property: n.name.text ?? null };
      return { object: n.expression, property: keyText(n.argumentExpression) };
    },
  };
}

/**
 * @param {any} ts
 * @param {any} sf
 * @param {string} file
 * @param {Set<string>} sources
 * @returns {FileIndex}
 */
function indexTs(ts, sf, file, sources) {
  const K = ts.SyntaxKind;
  /** @type {Map<string, number>} */
  const bound = new Map();
  /** @param {string} name */
  const bind = (name) => bound.set(name, (bound.get(name) ?? 0) + 1);
  /** @param {any} n @param {(name: string) => void} add */
  const names = (n, add) => {
    if (!n) return;
    if (n.kind === K.Identifier) add(n.text);
    else if (n.kind === K.ObjectBindingPattern || n.kind === K.ArrayBindingPattern) for (const e of n.elements) names(e.name, add);
  };
  /** @type {Map<string, any>} */
  const constInit = new Map();
  /** @type {Map<string, any>} */
  const functions = new Map();
  /** @type {FileIndex} */
  const index = { file, adapter: tsAdapter(ts), consts: new Map(), imports: new Map(), exports: new Map(), providers: [], passers: [] };
  /** @type {Set<string>} */
  const providerTags = new Set(["ThemeProvider"]);
  /** @type {Map<string, string>} */
  const passerTags = new Map();
  /** @type {any[]} */
  const openings = [];
  /** @param {any} n */
  const exported = (n) => (n.modifiers ?? []).some((/** @type {any} */ m) => m.kind === K.ExportKeyword);

  /** @param {any} node */
  const visit = (node) => {
    switch (node.kind) {
      case K.ImportDeclaration: {
        const source = node.moduleSpecifier.text;
        const clause = node.importClause;
        if (clause?.name) {
          bind(clause.name.text);
          index.imports.set(clause.name.text, { source, imported: "default" });
        }
        const nb = clause?.namedBindings;
        if (nb?.kind === K.NamespaceImport) {
          bind(nb.name.text);
          index.imports.set(nb.name.text, { source, imported: "*" });
        } else if (nb?.kind === K.NamedImports) {
          for (const e of nb.elements) {
            const imported = (e.propertyName ?? e.name).text;
            bind(e.name.text);
            index.imports.set(e.name.text, { source, imported });
            if (imported === "ThemeProvider" && isVaneSource(source, sources)) providerTags.add(e.name.text);
            if (PASSED_DOWN[imported] && isVaneSource(source, sources)) passerTags.set(e.name.text, imported);
          }
        }
        break;
      }
      case K.VariableStatement:
        if (exported(node)) for (const d of node.declarationList.declarations) names(d.name, (name) => index.exports.set(name, { local: name }));
        break;
      case K.VariableDeclaration:
        names(node.name, bind);
        if (node.name.kind === K.Identifier && node.initializer && node.parent && node.parent.flags & ts.NodeFlags.Const) constInit.set(node.name.text, node.initializer);
        break;
      case K.Parameter:
        names(node.name, bind);
        break;
      case K.FunctionDeclaration:
      case K.ClassDeclaration:
        if (node.name) bind(node.name.text);
        if (node.kind === K.FunctionDeclaration && node.name) functions.set(node.name.text, node);
        break;
      case K.ExportDeclaration:
        if (node.exportClause?.kind === K.NamedExports) {
          for (const e of node.exportClause.elements) {
            const local = (e.propertyName ?? e.name).text;
            index.exports.set(e.name.text, node.moduleSpecifier ? { from: { source: node.moduleSpecifier.text, imported: local } } : { local });
          }
        }
        break;
      case K.ExportAssignment:
        index.exports.set("default", node.expression.kind === K.Identifier ? { local: node.expression.text } : { node: node.expression });
        break;
      case K.JsxOpeningElement:
      case K.JsxSelfClosingElement:
        openings.push(node);
        break;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);

  for (const [name, init] of constInit) if (bound.get(name) === 1) index.consts.set(name, init);
  const A = index.adapter;
  /** @param {any} n */
  const fn = (n) => {
    n = A.unwrap(n);
    if (n?.kind === K.Identifier && bound.get(n.text) === 1) n = A.unwrap(constInit.get(n.text) ?? functions.get(n.text));
    return n;
  };

  for (const opening of openings) {
    const tag = opening.tagName.kind === K.Identifier ? opening.tagName.text : null;
    const isProvider = tag !== null && providerTags.has(tag);
    /** @type {Provider} */
    const p = { element: null, replace: false, unknown: false, scoped: false };
    let relevant = isProvider;
    for (const a of opening.attributes.properties) {
      if (a.kind === K.JsxSpreadAttribute) {
        if (isProvider) p.unknown = true;
        continue;
      }
      const name = a.name.kind === K.Identifier ? a.name.text : "";
      const init = a.initializer;
      const expr = init?.kind === K.JsxExpression ? init.expression : init;
      const absent = expr?.kind === K.Identifier && expr.text === "undefined" || expr?.kind === K.NullKeyword;
      if (name === "themeDefaults") {
        relevant = true;
        if (init?.kind === K.JsxExpression && expr && !absent) p.defaults = expr;
        else if (!absent) p.unknown = true;
      } else if (name === "themeOverride") {
        relevant = true;
        if (!absent && !tsIdentity(ts, A, fn(expr))) p.unknown = true;
      } else if (name === "theme" && isProvider) {
        if (!absent) p.unknown = true;
      } else if (name === "mergeStrategy" && (isProvider || relevant)) {
        const s = expr && (expr.kind === K.StringLiteral || expr.kind === K.NoSubstitutionTemplateLiteral) ? expr.text : undefined;
        if (s === "replace") p.replace = true;
        else if (s !== "merge" && !absent) p.unknown = true;
      }
    }
    if (relevant) {
      p.scoped = opening.kind === K.JsxSelfClosingElement || !tsPassesThrough(ts, A, opening.parent, bound);
      index.providers.push(p);
    }
    const passer = tag !== null ? passerTags.get(tag) : undefined;
    if (passer) {
      const props = opening.attributes.properties;
      index.passers.push({
        name: passer,
        element: null,
        attrs: props.filter((/** @type {any} */ a) => a.kind === K.JsxAttribute && a.name.kind === K.Identifier).map((/** @type {any} */ a) => a.name.text),
        on: props
          .filter(
            (/** @type {any} */ a) =>
              a.kind === K.JsxAttribute &&
              a.name.kind === K.Identifier &&
              (!a.initializer || (a.initializer.kind === K.JsxExpression && a.initializer.expression?.kind === K.TrueKeyword)),
          )
          .map((/** @type {any} */ a) => a.name.text),
        spread: props.some((/** @type {any} */ a) => a.kind === K.JsxSpreadAttribute),
        scoped: opening.kind === K.JsxSelfClosingElement || !tsPassesThrough(ts, A, opening.parent, bound),
      });
    }
  }
  return index;
}

/**
 * The TypeScript form of `estreeIdentity`.
 * @param {any} ts
 * @param {Adapter} A
 * @param {any} n
 */
function tsIdentity(ts, A, n) {
  const K = ts.SyntaxKind;
  if (!n || (n.kind !== K.ArrowFunction && n.kind !== K.FunctionExpression && n.kind !== K.FunctionDeclaration)) return false;
  const param = n.parameters[0];
  if (param?.name.kind !== K.Identifier) return false;
  let body = n.body;
  if (body?.kind === K.Block) {
    if (body.statements.length !== 1 || body.statements[0].kind !== K.ReturnStatement) return false;
    body = body.statements[0].expression;
  }
  body = A.unwrap(body);
  return body?.kind === K.Identifier && body.text === param.name.text;
}

/**
 * The TypeScript form of `estreePassesThrough`.
 * @param {any} ts
 * @param {Adapter} A
 * @param {any} element The provider's JsxElement.
 * @param {Map<string, number>} bound
 */
function tsPassesThrough(ts, A, element, bound) {
  const K = ts.SyntaxKind;
  const FUNCTION = new Set([K.FunctionDeclaration, K.FunctionExpression, K.ArrowFunction, K.MethodDeclaration, K.Constructor, K.GetAccessor, K.SetAccessor]);
  /** @param {any} n @param {(name: string) => void} add */
  const names = (n, add) => {
    if (!n) return;
    if (n.kind === K.Identifier) add(n.text);
    else if (n.kind === K.ObjectBindingPattern || n.kind === K.ArrayBindingPattern) for (const e of n.elements) if (e.kind === K.BindingElement) names(e.name, add);
  };
  /** @type {Set<string>} */
  const outer = new Set();
  /** @param {string} n */
  const add = (n) => outer.add(n);
  for (let cur = element.parent; cur; cur = cur.parent) {
    if (!FUNCTION.has(cur.kind)) continue;
    for (const p of cur.parameters) names(p.name, add);
    /** @param {any} n */
    const walk = (n) => {
      if (n === element) return;
      if (n.kind === K.VariableDeclaration || n.kind === K.Parameter) names(n.name, add);
      else if ((n.kind === K.FunctionDeclaration || n.kind === K.ClassDeclaration) && n.name) add(n.name.text);
      ts.forEachChild(n, walk);
    };
    if (cur.body) walk(cur.body);
  }

  /** @param {any} n @param {Names} set */
  const refs = (n, set) => {
    let hit = false;
    /** @param {any} x */
    const walk = (x) => {
      if (hit) return;
      if (x.kind === K.ThisKeyword || (x.kind === K.Identifier && set.has(x.text))) {
        hit = true;
        return;
      }
      if (x.kind === K.JsxElement || x.kind === K.JsxSelfClosingElement || x.kind === K.JsxFragment) {
        hit = jsx(x, set);
        return;
      }
      if (x.kind === K.PropertyAccessExpression) return walk(x.expression);
      if (x.kind === K.PropertyAssignment) return walk(x.initializer);
      if (x.kind === K.TypeReference || x.kind === K.TypeLiteral) return;
      ts.forEachChild(x, walk);
    };
    walk(n);
    return hit;
  };

  const SAFE = new Set([
    K.StringLiteral, K.NumericLiteral, K.BigIntLiteral, K.NoSubstitutionTemplateLiteral, K.TemplateExpression, K.TrueKeyword, K.FalseKeyword, K.NullKeyword,
    K.PrefixUnaryExpression, K.PostfixUnaryExpression, K.TypeOfExpression, K.VoidExpression, K.ArrowFunction, K.FunctionExpression, K.RegularExpressionLiteral,
  ]);
  /** @param {any} n @param {Names} set @returns {boolean} */
  const leaf = (n, set) => {
    n = A.unwrap(n);
    if (!n || SAFE.has(n.kind)) return false;
    switch (n.kind) {
      case K.JsxElement:
      case K.JsxSelfClosingElement:
      case K.JsxFragment:
        return jsx(n, set);
      case K.ConditionalExpression:
        return leaf(n.whenTrue, set) || leaf(n.whenFalse, set);
      case K.BinaryExpression: {
        const op = n.operatorToken.kind;
        if (op === K.AmpersandAmpersandToken) return leaf(n.right, set);
        if (op === K.BarBarToken || op === K.QuestionQuestionToken) return leaf(n.left, set) || leaf(n.right, set);
        if (op === K.CommaToken) return leaf(n.right, set);
        return false;
      }
      case K.ArrayLiteralExpression:
        return n.elements.some((/** @type {any} */ e) => leaf(e.kind === K.SpreadElement ? e.expression : e, set));
      case K.AwaitExpression:
        return leaf(n.expression, set);
      case K.CallExpression: {
        const callee = A.unwrap(n.expression);
        const cb = n.arguments[0] && A.unwrap(n.arguments[0]);
        if (callee?.kind === K.PropertyAccessExpression && (callee.name.text === "map" || callee.name.text === "flatMap") && cb && (cb.kind === K.ArrowFunction || cb.kind === K.FunctionExpression)) {
          const inner = widen(set);
          if (refs(callee.expression, set)) for (const p of cb.parameters) names(p.name, inner.add);
          if (cb.body.kind !== K.Block) return leaf(cb.body, inner);
          let hit = false;
          /** @param {any} x */
          const returns = (x) => {
            if (hit || FUNCTION.has(x.kind)) return;
            if (x.kind === K.ReturnStatement) hit = !!x.expression && leaf(x.expression, inner);
            else if (x.kind === K.VariableDeclaration && x.initializer && refs(x.initializer, inner)) names(x.name, (y) => inner.add(y));
            if (!hit) ts.forEachChild(x, returns);
          };
          ts.forEachChild(cb.body, returns);
          return hit;
        }
        return refs(n, set);
      }
      default:
        return refs(n, set);
    }
  };

  /** @param {any} el @param {Names} set @returns {boolean} */
  const jsx = (el, set) => {
    if (el.kind === K.JsxFragment) return children(el, set);
    const opening = el.kind === K.JsxElement ? el.openingElement : el;
    let tag = opening.tagName;
    const intrinsic = tag.kind === K.Identifier && !/^[A-Z_$]/.test(tag.text);
    while (tag.kind === K.PropertyAccessExpression) tag = tag.expression;
    if (tag.kind === K.ThisKeyword || (!intrinsic && tag.kind === K.Identifier && set.has(tag.text))) return true;
    for (const a of opening.attributes.properties) {
      if (a.kind === K.JsxSpreadAttribute) {
        if (refs(a.expression, set)) return true;
        continue;
      }
      const init = a.initializer;
      if (!init || (a.name.kind === K.Identifier && PLAIN_ATTRIBUTE.test(a.name.text))) continue;
      if (init.kind === K.JsxExpression ? init.expression && leaf(init.expression, set) : init.kind !== K.StringLiteral && jsx(init, set)) return true;
    }
    return el.kind === K.JsxElement && children(el, set);
  };

  /** @param {any} el @param {Names} set */
  const children = (el, set) =>
    el.children.some((/** @type {any} */ c) =>
      c.kind === K.JsxText ? false : c.kind === K.JsxExpression ? (c.dotDotDotToken ? true : !!c.expression && leaf(c.expression, set)) : jsx(c, set),
    );

  return children(element, passedIn(outer, bound));
}

// ---------------------------------------------------------------------------------------------
// Parsing other files

/**
 * @typedef {object} Env
 * @property {any} parser ESLint's parser for the linted file, if any.
 * @property {string} from A file to resolve `typescript` from.
 * @property {Set<string>} sources
 */

/** @type {Map<string, any>} */
const tsByDir = new Map();

/** @param {string} from */
function loadTs(from) {
  const dir = path.dirname(from);
  if (tsByDir.has(dir)) return tsByDir.get(dir);
  let ts = null;
  for (const base of [path.join(dir, "noop.js"), import.meta.url]) {
    try {
      ts = createRequire(base)("typescript");
      if (ts?.createSourceFile) break;
      ts = null;
    } catch {
      ts = null;
    }
  }
  tsByDir.set(dir, ts);
  return ts;
}

/**
 * Parses a file into an index, with ESLint's parser for the linted file, else the TypeScript
 * compiler. Null when neither can read it.
 * @param {string} file
 * @param {string} text
 * @param {Env} env
 * @returns {FileIndex | null}
 */
function parseIndex(file, text, env) {
  const parser = env.parser;
  if (parser && (typeof parser.parseForESLint === "function" || typeof parser.parse === "function")) {
    const options = { ecmaVersion: "latest", sourceType: "module", range: true, loc: true, filePath: file, ecmaFeatures: { jsx: !/\.[cm]?ts$/.test(file) } };
    try {
      const ast = parser.parseForESLint ? parser.parseForESLint(text, options).ast : parser.parse(text, options);
      setParents(ast);
      return indexEstree(ast, file, env.sources);
    } catch {
      // The linted file's parser cannot read this one (plain JS parser on a TSX file): try TypeScript.
    }
  }
  const ts = loadTs(env.from);
  if (!ts) return null;
  const ext = path.extname(file);
  const kind = ext === ".tsx" ? ts.ScriptKind.TSX : ext === ".jsx" ? ts.ScriptKind.JSX : /^\.[cm]?ts$/.test(ext) ? ts.ScriptKind.TS : ts.ScriptKind.JSX;
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
  return indexTs(ts, sf, file, env.sources);
}

/** @param {any} ast */
function setParents(ast) {
  /** @param {any} node @param {any} parent */
  const visit = (node, parent) => {
    if (node.parent === undefined) node.parent = parent;
    for (const [key, child] of Object.entries(node)) {
      if (key === "parent" || key === "loc" || key === "range" || key === "tokens" || key === "comments") continue;
      if (Array.isArray(child)) {
        for (const c of child) if (c && typeof c.type === "string") visit(c, node);
      } else if (child && typeof child === "object" && typeof child.type === "string") visit(child, node);
    }
  };
  visit(ast, null);
}

/** @type {Map<string, { mtimeMs: number, size: number, index: FileIndex | null, maybe: boolean, maybePasser: boolean }>} */
const fileCache = new Map();

/**
 * The index of a file on disk, cached until it changes. `maybe` says whether its text mentions
 * ThemeProvider settings at all, `maybePasser` whether it mentions a component of PASSED_DOWN.
 * @param {string} file
 * @param {Env} env
 * @param {boolean} onlyIfMaybe Skip parsing a file that mentions neither.
 */
function indexOf(file, env, onlyIfMaybe) {
  let stat;
  try {
    stat = fs.statSync(file);
  } catch {
    return undefined;
  }
  const hit = fileCache.get(file);
  if (hit && hit.mtimeMs === stat.mtimeMs && hit.size === stat.size && (hit.index || hit.maybe || hit.maybePasser || onlyIfMaybe)) return hit;
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    return undefined;
  }
  const maybe = MAYBE_PROVIDER.test(text);
  const maybePasser = MAYBE_PASSER.test(text);
  const entry = { mtimeMs: stat.mtimeMs, size: stat.size, maybe, maybePasser, index: maybe || maybePasser || !onlyIfMaybe ? parseIndex(file, text, env) : null };
  fileCache.set(file, entry);
  return entry;
}

// ---------------------------------------------------------------------------------------------
// Module resolution for imported values

/** @type {Map<string, { base: string, paths: [string, string[]][] } | null>} */
const tsconfigByRoot = new Map();

/** @param {string} root */
function aliases(root) {
  if (tsconfigByRoot.has(root)) return tsconfigByRoot.get(root) ?? null;
  /** @type {{ base: string, paths: [string, string[]][] } | null} */
  let out = null;
  for (const name of ["tsconfig.json", "jsconfig.json"]) {
    try {
      const raw = fs.readFileSync(path.join(root, name), "utf8");
      // JSON with comments and trailing commas.
      const json = JSON.parse(raw.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, s) => s ?? "").replace(/,(\s*[}\]])/g, "$1"));
      const co = json.compilerOptions ?? {};
      if (co.paths) out = { base: path.resolve(root, co.baseUrl ?? "."), paths: Object.entries(co.paths) };
      break;
    } catch {
      // No such file, or one the rules cannot read: no aliases.
    }
  }
  tsconfigByRoot.set(root, out);
  return out;
}

/** @param {string} base */
function withExtension(base) {
  for (const candidate of [base, ...EXTENSIONS.map((e) => base + e), ...EXTENSIONS.map((e) => path.join(base, "index" + e))]) {
    try {
      if (fs.statSync(candidate).isFile()) return candidate;
    } catch {
      // Try the next one.
    }
  }
  // `./theme.js` written for a `theme.ts` source.
  const m = /\.[cm]?js$/.exec(base);
  if (m) return withExtension(base.slice(0, -m[0].length));
  return null;
}

/**
 * @param {string} from
 * @param {string} source
 * @param {string} root
 */
function resolveModule(from, source, root) {
  if (source.startsWith(".") || path.isAbsolute(source)) return withExtension(path.resolve(path.dirname(from), source));
  const a = aliases(root);
  if (!a) return null;
  for (const [pattern, targets] of a.paths) {
    const star = pattern.indexOf("*");
    const head = star < 0 ? pattern : pattern.slice(0, star);
    const tail = star < 0 ? "" : pattern.slice(star + 1);
    if (star < 0 ? source !== pattern : !(source.startsWith(head) && source.endsWith(tail))) continue;
    const middle = star < 0 ? "" : source.slice(head.length, source.length - tail.length);
    for (const t of targets) {
      const found = withExtension(path.resolve(a.base, t.replace("*", middle)));
      if (found) return found;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// Reading values

/**
 * @typedef {object} Reader
 * @property {Env} env
 * @property {string} root
 */

/**
 * @param {FileIndex} index
 * @param {any} node
 * @param {Reader} reader
 * @param {number} depth
 * @returns {Value}
 */
function valueOf(index, node, reader, depth) {
  if (!node || depth > 25) return UNKNOWN;
  const A = index.adapter;
  node = A.unwrap(node);
  if (!node) return UNKNOWN;
  switch (A.kind(node)) {
    case "true":
      return { kind: "bool", value: true };
    case "false":
      return { kind: "bool", value: false };
    case "object": {
      /** @type {Map<string, Value>} */
      const entries = new Map();
      let open = false;
      for (const p of A.props(node)) {
        if (p.spread) {
          const v = valueOf(index, p.value, reader, depth + 1);
          if (v.kind === "object") {
            for (const [k, x] of v.entries) entries.set(k, x);
            open ||= v.open;
          } else open = true;
        } else if (p.key === null) open = true;
        else entries.set(p.key, valueOf(index, p.value, reader, depth + 1));
      }
      return { kind: "object", entries, open };
    }
    case "ident":
      return nameValue(index, A.name(node), reader, depth + 1);
    case "member": {
      const { object, property } = A.member(node);
      if (property === null) return UNKNOWN;
      const o = valueOf(index, object, reader, depth + 1);
      if (o.kind !== "object") return UNKNOWN;
      return o.entries.get(property) ?? (o.open ? UNKNOWN : EMPTY);
    }
    default:
      return UNKNOWN;
  }
}

/**
 * @param {FileIndex} index
 * @param {string} name
 * @param {Reader} reader
 * @param {number} depth
 * @returns {Value}
 */
function nameValue(index, name, reader, depth) {
  if (name === "undefined") return EMPTY;
  const init = index.consts.get(name);
  if (init) return valueOf(index, init, reader, depth);
  const imp = index.imports.get(name);
  if (imp) {
    if (imp.imported === "*") {
      const target = moduleIndex(index.file, imp.source, reader);
      if (!target) return UNKNOWN;
      /** @type {Map<string, Value>} */
      const entries = new Map();
      for (const key of target.exports.keys()) if (key !== "default") entries.set(key, exportValue(target, key, reader, depth + 1));
      return { kind: "object", entries, open: false };
    }
    const target = moduleIndex(index.file, imp.source, reader);
    return target ? exportValue(target, imp.imported, reader, depth + 1) : UNKNOWN;
  }
  return UNKNOWN;
}

/**
 * @param {string} from
 * @param {string} source
 * @param {Reader} reader
 */
function moduleIndex(from, source, reader) {
  const file = resolveModule(from, source, reader.root);
  return file ? indexOf(file, reader.env, false)?.index ?? null : null;
}

/**
 * @param {FileIndex} index
 * @param {string} name
 * @param {Reader} reader
 * @param {number} depth
 * @returns {Value}
 */
function exportValue(index, name, reader, depth) {
  if (depth > 25) return UNKNOWN;
  const e = index.exports.get(name);
  if (!e) return UNKNOWN;
  if (e.node) return valueOf(index, e.node, reader, depth);
  if (e.local) return nameValue(index, e.local, reader, depth);
  if (e.from) {
    const target = moduleIndex(index.file, e.from.source, reader);
    return target ? exportValue(target, e.from.imported, reader, depth + 1) : UNKNOWN;
  }
  return UNKNOWN;
}

// ---------------------------------------------------------------------------------------------
// The project

/** @type {Map<string, string>} */
const rootOfDir = new Map();

/** @param {string} file */
export function projectRoot(file) {
  const start = path.dirname(path.resolve(file));
  const hit = rootOfDir.get(start);
  if (hit) return hit;
  let dir = start;
  for (;;) {
    if (fs.existsSync(path.join(dir, "package.json"))) break;
    const up = path.dirname(dir);
    if (up === dir) {
      dir = start;
      break;
    }
    dir = up;
  }
  rootOfDir.set(start, dir);
  return dir;
}

/**
 * Code files of the project: everything under its root except dependencies, build output,
 * hidden folders and folders that are packages of their own.
 * @param {string} root
 * @returns {{ files: string[], complete: boolean }}
 */
function projectFiles(root) {
  /** @type {string[]} */
  const files = [];
  /** @type {string[]} */
  const stack = [root];
  while (stack.length) {
    const dir = /** @type {string} */ (stack.pop());
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name.startsWith(".") || SKIP_DIRS.has(e.name) || TEST_DIRS.has(e.name)) continue;
        if (fs.existsSync(path.join(full, "package.json"))) continue;
        stack.push(full);
      } else if (e.isFile() && CODE_FILE.test(e.name) && !/\.d\.[cm]?ts$/.test(e.name) && !TEST_FILE.test(e.name)) {
        files.push(full);
        if (files.length > MAX_FILES) return { files, complete: false };
      }
    }
  }
  return { files, complete: true };
}

/** @type {Map<string, { mtimeMs: number, size: number, specifiers: string[] }>} */
const specifierCache = new Map();

/**
 * The project files a file imports (relative paths and tsconfig aliases).
 * @param {string} file
 * @param {string} root
 * @returns {string[]}
 */
function importsOf(file, root) {
  let stat;
  try {
    stat = fs.statSync(file);
  } catch {
    return [];
  }
  let hit = specifierCache.get(file);
  if (!hit || hit.mtimeMs !== stat.mtimeMs || hit.size !== stat.size) {
    let text = "";
    try {
      text = fs.readFileSync(file, "utf8");
    } catch {
      // Unreadable: it imports nothing the rules can see.
    }
    hit = { mtimeMs: stat.mtimeMs, size: stat.size, specifiers: [...new Set([...text.matchAll(SPECIFIER)].map((m) => m[1]))] };
    specifierCache.set(file, hit);
  }
  /** @type {string[]} */
  const out = [];
  for (const spec of hit.specifiers) {
    const target = resolveModule(file, spec, root);
    if (target) out.push(target);
  }
  return out;
}

/**
 * @typedef {object} Project
 * @property {{ index: FileIndex, provider: Provider }[]} providers Providers in files on disk.
 * @property {{ index: FileIndex, passer: Passer }[]} passers Parents in PASSED_DOWN in files on disk.
 * @property {boolean} unreadable A file mentions provider settings that could not be parsed,
 *   or the project was too large to read.
 * @property {boolean} passersUnreadable A file that mentions a component of PASSED_DOWN could not
 *   be parsed, or the project was too large to read.
 * @property {string} root
 * @property {Map<string, Set<string>>} reach File -> the files it imports, directly or not.
 */

/** @type {Map<string, { at: number, project: Project }>} */
const projects = new Map();

/**
 * @param {string} root
 * @param {Env} env
 * @returns {Project}
 */
function projectOf(root, env) {
  const hit = projects.get(root);
  if (hit && Date.now() - hit.at < RESCAN_MS) return hit.project;
  const { files, complete } = projectFiles(root);
  /** @type {Project} */
  const project = { providers: [], passers: [], unreadable: !complete, passersUnreadable: !complete, root, reach: new Map() };
  for (const file of files) {
    const entry = indexOf(file, env, true);
    if (!entry?.maybe && !entry?.maybePasser) continue;
    if (!entry.index) {
      if (entry.maybe) project.unreadable = true;
      if (entry.maybePasser) project.passersUnreadable = true;
      continue;
    }
    for (const provider of entry.index.providers) project.providers.push({ index: entry.index, provider });
    for (const passer of entry.index.passers) project.passers.push({ index: entry.index, passer });
  }
  projects.set(root, { at: Date.now(), project });
  return project;
}

/**
 * Whether `file` renders components from `target`: `target` is among the files it imports,
 * directly or through others.
 * @param {Project} project
 * @param {string} file
 * @param {string} target
 */
function reaches(project, file, target) {
  let seen = project.reach.get(file);
  if (!seen) {
    seen = new Set();
    const queue = importsOf(file, project.root);
    while (queue.length) {
      const next = /** @type {string} */ (queue.pop());
      if (seen.has(next)) continue;
      seen.add(next);
      if (seen.size > MAX_FILES) break;
      queue.push(...importsOf(next, project.root));
    }
    project.reach.set(file, seen);
  }
  return seen.has(target);
}

// ---------------------------------------------------------------------------------------------
// Defaults of one element

/**
 * @typedef {object} FileProviders
 * @property {FileIndex} index The linted file, from its own syntax tree.
 * @property {Map<any, Provider>} byElement
 * @property {Project} project
 * @property {Reader} reader
 * @property {string} file
 */

/** @type {WeakMap<object, FileProviders>} */
const byAst = new WeakMap();

/**
 * @param {import("eslint").Rule.RuleContext} context
 * @param {Set<string>} sources
 * @returns {FileProviders}
 */
function fileProviders(context, sources) {
  const ast = context.sourceCode.ast;
  const hit = byAst.get(ast);
  if (hit) return hit;
  const file = path.resolve(context.physicalFilename ?? context.filename ?? path.join(context.cwd ?? process.cwd(), "file.tsx"));
  /** @type {Env} */
  const env = { parser: /** @type {any} */ (context).languageOptions?.parser, from: file, sources };
  const root = projectRoot(file);
  const index = indexEstree(ast, file, sources);
  const project = projectOf(root, env);
  const state = {
    index,
    byElement: new Map(index.providers.map((p) => [p.element, p])),
    project: { ...project, providers: project.providers.filter((p) => p.index.file !== file), passers: project.passers.filter((p) => p.index.file !== file) },
    reader: { env, root },
    file,
  };
  byAst.set(ast, state);
  return state;
}

/**
 * @param {Value} v
 * @param {string} theme
 * @returns {Value | null}
 */
function nodeAt(v, theme) {
  for (const part of theme.split(".")) {
    if (v.kind === "unknown") return UNKNOWN;
    if (v.kind !== "object") return null;
    const next = v.entries.get(part);
    if (!next) return v.open ? UNKNOWN : null;
    v = next;
  }
  return v;
}

/**
 * @param {unknown} obj
 * @param {string} theme
 * @returns {Record<string, unknown> | null}
 */
function plainAt(obj, theme) {
  /** @type {any} */
  let v = obj;
  for (const part of theme.split(".")) {
    if (!v || typeof v !== "object") return null;
    v = v[part];
  }
  return v && typeof v === "object" ? v : null;
}

/**
 * What the ThemeProviders the rules can see do to a component's defaults at one element:
 * `defaults` holds the props that are on, `uncertain` the categories a provider may change and
 * `all` says that any default may have changed.
 * @param {FileProviders} fp
 * @param {import("./model.js").ComponentModel} comp
 * @param {{ themeDefaults?: unknown }} settings
 * @param {any} element
 * @returns {{ defaults: Set<string>, uncertain: Set<string>, all: boolean }}
 */
function providerDefaults(fp, comp, settings, element) {
  const declared = settings.themeDefaults && typeof settings.themeDefaults === "object" ? settings.themeDefaults : null;
  const declaredProps = declared ? plainAt(declared, comp.theme) : null;
  const declaredNode = declaredProps && currentProps(comp, Object.entries(declaredProps));

  /** @type {Set<string>} */
  let defaults = new Set(comp.defaults);
  /** @type {Set<string>} */
  const uncertain = new Set();
  let all = false;

  /** @param {Map<string, unknown>} node */
  const applyPlain = (node) => {
    for (const [prop, on] of node) {
      if (typeof on !== "boolean" || !comp.categories.has(prop)) continue;
      setProp(prop, on);
    }
  };
  /** @param {string} prop @param {boolean} on */
  const setProp = (prop, on) => {
    const category = /** @type {string} */ (comp.categories.get(prop));
    if (on) {
      if (!MULTI_VALUE_CATEGORIES.has(category)) for (const d of defaults) if (comp.categories.get(d) === category) defaults.delete(d);
      defaults.add(prop);
    } else defaults.delete(prop);
  };

  // Providers around the element in this file, outermost first.
  /** @type {Provider[]} */
  const around = [];
  for (let cur = element.parent; cur; cur = cur.parent) {
    const p = cur.type === "JSXElement" ? fp.byElement.get(cur) : undefined;
    if (p) around.unshift(p);
  }
  if (declaredNode && !around.some((p) => p.replace)) applyPlain(declaredNode);
  for (const p of around) {
    if (p.replace) {
      defaults = new Set(comp.defaults);
      uncertain.clear();
      all = false;
    }
    if (p.unknown) all = true;
    if (!p.defaults) continue;
    const node = nodeAt(valueOf(fp.index, p.defaults, fp.reader, 0), comp.theme);
    if (!node) continue;
    if (node.kind !== "object") {
      all = true;
      continue;
    }
    for (const [prop, v] of currentProps(comp, node.entries)) {
      if (!comp.categories.has(prop)) continue;
      if (v.kind === "bool") setProp(prop, v.value);
      else uncertain.add(/** @type {string} */ (comp.categories.get(prop)));
    }
    if (node.open) all = true;
  }

  // Every other provider may wrap the element at runtime.
  const others = [
    ...fp.index.providers.filter((p) => !around.includes(p)).map((provider) => ({ index: fp.index, provider })),
    ...fp.project.providers,
  ];
  if (fp.project.unreadable && !declared) all = true;
  for (const { index, provider } of others) {
    if (!mayWrap(fp, index, provider)) continue;
    if (provider.unknown && !declared) all = true;
    if (provider.replace && declaredNode) for (const prop of declaredNode.keys()) if (comp.categories.has(prop)) uncertain.add(/** @type {string} */ (comp.categories.get(prop)));
    if (!provider.defaults) continue;
    const node = nodeAt(valueOf(index, provider.defaults, fp.reader, 0), comp.theme);
    if (!node) continue;
    if (node.kind !== "object") {
      if (!declared) all = true;
      continue;
    }
    for (const [prop, v] of currentProps(comp, node.entries)) {
      const category = comp.categories.get(prop);
      if (!category) continue;
      // The app's declared defaults already say this.
      if (declaredNode && v.kind === "bool" && declaredNode.get(prop) === v.value) continue;
      uncertain.add(category);
    }
    if (node.open && !declared) all = true;
  }
  return { defaults, uncertain, all };
}

/**
 * Whether a provider or a parent of PASSED_DOWN that is not around the element may still wrap it
 * at runtime. One that wraps only elements written in its own file reaches the files that file
 * imports, and the rest of its own file when it renders a component or calls a function declared
 * there; any other may wrap anything.
 * @param {FileProviders} fp
 * @param {FileIndex} index Its file.
 * @param {{ scoped: boolean, local?: boolean }} wrapper
 */
function mayWrap(fp, index, wrapper) {
  if (!wrapper.scoped) return true;
  if (index === fp.index) return wrapper.local === true;
  return reaches(fp.project, index.file, fp.file);
}

/**
 * The prop of a category that is on for certain, from what `providerDefaults` returned.
 * @param {{ defaults: Set<string>, uncertain: Set<string>, all: boolean }} d
 * @param {import("./model.js").ComponentModel} comp
 * @param {string} category
 * @returns {string | null}
 */
function certainIn(d, comp, category) {
  if (d.all || d.uncertain.has(category)) return null;
  for (const p of d.defaults) if (comp.categories.get(p) === category) return p;
  return null;
}

/**
 * The value an element sets for a category: the prop that is on, `null` when the rules cannot
 * tell (a spread, a value that is not a literal), `undefined` when it sets none.
 * @param {any} opening
 * @param {import("./model.js").ComponentModel} comp
 * @param {string} category
 * @returns {string | null | undefined}
 */
function explicitIn(opening, comp, category) {
  /** @type {string | null | undefined} */
  let value;
  for (const a of opening.attributes) {
    if (a.type !== "JSXAttribute" || a.name.type !== "JSXIdentifier" || comp.categories.get(a.name.name) !== category) continue;
    const v = a.value;
    const expr = v?.type === "JSXExpressionContainer" ? v.expression : undefined;
    if (v === null || (expr?.type === "Literal" && expr.value === true)) value = value === undefined ? a.name.name : null;
    else if (!(expr?.type === "Literal" && expr.value === false)) return null;
  }
  return value;
}

/**
 * What the element takes from a parent of PASSED_DOWN, by category: the prop it gets, `null`
 * when the rules cannot tell. Parents around it in its file decide; parents elsewhere that may
 * wrap it make what they pass uncertain.
 * @param {import("eslint").Rule.RuleContext} context
 * @param {FileProviders} fp
 * @param {import("./jsx.js").FileInfo} info
 * @param {any} element
 * @param {string} name The element's component.
 * @returns {Map<string, { value: string | null, from: string }>}
 */
function passedDown(context, fp, info, element, name) {
  /** @type {Map<string, Map<string, string | null>>} */
  const outsideCache = new Map();
  /** @type {Map<string, ReturnType<typeof providerDefaults>>} */
  const defaultsCache = new Map();
  /**
   * A component's defaults as the providers that may wrap this element leave them.
   * @param {string} component
   * @param {import("./model.js").ComponentModel} model
   */
  const defaultsAt = (component, model) => {
    let d = defaultsCache.get(component);
    if (!d) defaultsCache.set(component, (d = providerDefaults(fp, model, info.settings, element)));
    return d;
  };
  /**
   * Categories that parents outside the element's ancestors may hand to a component, each with
   * the prop they all hand down, or null when that is unknown or differs between them.
   * @param {string} receiver
   */
  const outside = (receiver) => {
    const hit = outsideCache.get(receiver);
    if (hit) return hit;
    /** @type {Map<string, string | null>} */
    const out = new Map();
    /** @param {string} k @param {string | null} value */
    const add = (k, value) => out.set(k, out.has(k) && out.get(k) !== value ? null : value);
    const rc = info.model.components.get(receiver);
    const occurrences = [
      ...fp.index.passers.filter((p) => !isAncestor(p.element, element)).map((passer) => ({ index: fp.index, passer })),
      ...fp.project.passers,
    ];
    for (const { index, passer } of occurrences) {
      const spec = PASSED_DOWN[passer.name];
      const pc = info.model.components.get(passer.name);
      if (!rc || !pc || !spec.to.includes(receiver) || !mayWrap(fp, index, passer)) continue;
      for (const k of spec.categories) {
        if (out.get(k) === null && out.has(k)) continue;
        const set = passer.attrs.filter((a) => pc.categories.get(a) === k);
        if (passer.spread) add(k, null);
        else if (set.length) add(k, set.length === 1 && passer.on.includes(set[0]) ? set[0] : null);
        else if (spec.mode !== "explicit") {
          // Without a prop it passes its own default ("resolved"), or only a default that a
          // ThemeProvider changed ("changed").
          const own = certainIn(defaultsAt(passer.name, pc), pc, k);
          const lib = [...pc.defaults].find((p) => pc.categories.get(p) === k);
          if (own === null) add(k, null);
          else if (spec.mode === "resolved" || own !== lib) add(k, own);
        }
      }
    }
    if (fp.project.passersUnreadable) for (const spec of Object.values(PASSED_DOWN)) if (spec.to.includes(receiver)) for (const k of spec.categories) out.set(k, null);
    outsideCache.set(receiver, out);
    return out;
  };

  /** @type {Map<string, { value: string | null, from: string }>} */
  const state = new Map();
  /** @type {any[]} */
  const chain = [];
  for (let cur = element.parent; cur; cur = cur.parent) if (cur.type === "JSXElement") chain.unshift(cur);
  for (const el of chain) {
    const parent = componentOf(info, el.openingElement);
    const spec = parent ? PASSED_DOWN[parent] : undefined;
    const pc = parent ? info.model.components.get(parent) : undefined;
    if (!parent || !spec || !pc) continue;
    for (const k of spec.categories) {
      const outer = state.get(k);
      /** @type {string | null | undefined} */
      let value = el.openingElement.attributes.some((/** @type {any} */ a) => a.type === "JSXSpreadAttribute") ? null : explicitIn(el.openingElement, pc, k);
      if (value === undefined) {
        if (outer && PASSED_DOWN[outer.from].to.includes(parent)) value = outer.value;
        else {
          /** @type {string | null | undefined} What the parent hands down on its own. */
          let mine;
          if (spec.mode === "resolved") mine = certainIn(providerDefaults(fp, pc, info.settings, el), pc, k);
          else if (spec.mode === "changed") {
            // Only a default a ThemeProvider changed reaches the children.
            const own = certainIn(providerDefaults(fp, pc, info.settings, el), pc, k);
            if (own === null) mine = null;
            else if (own !== [...pc.defaults].find((p) => pc.categories.get(p) === k)) mine = own;
          }
          // A parent elsewhere may wrap this one and hand it a value to pass on instead: known
          // only when that is the same.
          const around = outside(parent);
          value = around.has(k) ? (mine !== undefined && around.get(k) === mine ? mine : null) : mine;
        }
      }
      if (value !== undefined) state.set(k, { value, from: parent });
    }
  }

  /** @type {Map<string, { value: string | null, from: string, orOwn?: boolean }>} */
  const out = new Map();
  for (const [k, s] of state) if (PASSED_DOWN[s.from].to.includes(name)) out.set(k, s);
  // A parent elsewhere may wrap the element or not: the element gets what it hands down, or its
  // own default.
  for (const [k, value] of outside(name)) if (!out.has(k)) out.set(k, { value, from: "", orOwn: true });
  return out;
}

/** @param {any} maybe @param {any} node */
function isAncestor(maybe, node) {
  for (let cur = node.parent; cur; cur = cur.parent) if (cur === maybe) return true;
  return false;
}

/**
 * Which props of a component are defaults for one element, given every ThemeProvider the
 * rules can see and what a parent such as a Field hands to it. `isDefault(prop)` is true only
 * when the prop is a default for certain; `isDefault.from(prop)` names the parent it comes from,
 * when it comes from one.
 * @param {import("eslint").Rule.RuleContext} context
 * @param {import("./model.js").ComponentModel} comp
 * @param {import("./jsx.js").FileInfo} info
 * @param {any} element
 * @returns {((prop: string) => boolean) & { from: (prop: string) => string | undefined }}
 */
export function defaultsFor(context, comp, info, element) {
  const fp = fileProviders(context, new Set(info.settings.importSources ?? []));
  const d = providerDefaults(fp, comp, info.settings, element);
  const name = componentOf(info, element.openingElement);
  const passed = name && RECEIVERS.has(name) ? passedDown(context, fp, info, element, name) : new Map();
  /** @param {string} written */
  const isDefault = (written) => {
    if (d.all) return false;
    const prop = currentName(comp, written);
    const got = passed.get(/** @type {string} */ (comp.categories.get(prop)));
    const own = d.defaults.has(prop) && !d.uncertain.has(/** @type {string} */ (comp.categories.get(prop)));
    // The parent's value replaces the component's own default (a ThemeProvider's too). A parent
    // elsewhere may wrap the element or not, so the prop repeats a default only when it is both.
    if (got) return got.value === prop && (!got.orOwn || own);
    return own;
  };
  /** @param {string} prop */
  const from = (prop) => {
    const got = passed.get(/** @type {string} */ (comp.categories.get(prop)));
    return got && got.value === prop && !got.orOwn ? got.from : undefined;
  };
  return Object.assign(isDefault, { from });
}

/**
 * Whether one of the named parents of PASSED_DOWN (a Field, a Label) is around the element in its
 * file, or may wrap it at runtime from elsewhere.
 * @param {import("eslint").Rule.RuleContext} context
 * @param {import("./jsx.js").FileInfo} info
 * @param {any} element
 * @param {string[]} names
 */
export function mayBeInside(context, info, element, names) {
  for (let cur = element.parent; cur; cur = cur.parent) {
    if (cur.type === "JSXElement" && names.includes(componentOf(info, cur.openingElement) ?? "")) return true;
  }
  const fp = fileProviders(context, new Set(info.settings.importSources ?? []));
  if (fp.project.passersUnreadable) return true;
  const occurrences = [...fp.index.passers.map((passer) => ({ index: fp.index, passer })), ...fp.project.passers];
  return occurrences.some(({ index, passer }) => names.includes(passer.name) && !isAncestor(passer.element, element) && mayWrap(fp, index, passer));
}
