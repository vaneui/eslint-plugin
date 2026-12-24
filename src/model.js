// What the rules know about @vaneui/ui: each component's defaults, which category each of
// its boolean props belongs to, and which Tailwind class each prop emits. Read from the
// copy of @vaneui/ui the linted file resolves, so the rules match the version installed;
// a snapshot of the release this package was built with is the fallback.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

/**
 * @typedef {object} ComponentModel
 * @property {string} theme Path of the component's node in `defaultTheme`, such as `card.header`.
 * @property {Set<string>} defaults Props that are on by default.
 * @property {Map<string, string>} categories Prop -> its category (`size`, `appearance`, `items`...).
 * @property {Map<string, string>} classes Tailwind class -> the prop that emits it.
 * @property {boolean} sizesText Its size prop sets its font size (with padding, gap and radius).
 * @property {Set<string>} builtIn Classes it always renders, whatever its props.
 * @property {boolean} surface An appearance paints its background, not only its text.
 * @property {Map<string, string>} renamed The library's renamed props, old name -> new name. Both are
 *   in `categories` and do the same; `defaults` and `classes` hold the new name only.
 */

/**
 * @typedef {object} Model
 * @property {string} version Version of the library the model was read from.
 * @property {"installed" | "snapshot"} source
 * @property {Map<string, ComponentModel>} components Keyed by the exported component name.
 * @property {Record<string, readonly string[]>} keys `ComponentKeys`: each category's props in the library's order.
 * @property {boolean} newNames The library knows the new prop names: `as` next to `tag`, `prefix` and
 *   `suffix` next to `startSection` and `endSection`, and those of `DeprecatedKeys`.
 */

/**
 * @typedef {object} SnapshotComponent
 * @property {string} theme
 * @property {string[]} defaults
 * @property {string[]} categories The component's categories; their props are in `keys`.
 * @property {string[]} [noClass] Props of those categories that do not emit their class from
 *   `classes` on this component.
 * @property {true} [text] Its size prop sets its font size: it renders a `--fs` font-size class.
 * @property {true} [surface] An appearance paints its background: it renders a `bg-` class.
 * @property {string[]} [builtIn] Plain classes it renders with every prop off and that no single
 *   prop removes.
 */

/**
 * @typedef {object} Snapshot
 * @property {string} version
 * @property {Record<string, readonly string[]>} keys
 * @property {Record<string, string>} classes Tailwind class -> the prop that emits it (the same
 *   on every component that emits it).
 * @property {Record<string, SnapshotComponent>} components
 * @property {Record<string, string>} [renamed] `DeprecatedKeys`: old prop name -> new name. Missing for
 *   a library from before the new names.
 */

/**
 * A theme node of `defaultTheme`.
 * @typedef {{ defaults: Record<string, unknown>, categories: readonly string[], getClasses: (props: Record<string, boolean>) => string[] }} ThemeNode
 */

/**
 * Categories whose props add up instead of replacing each other: `borderT borderB` draws
 * both sides and `marginT marginB` sets both margins. Only their reset (`noBorder`,
 * `noMargin`) conflicts with the others. Mirrors MULTI_VALUE_CATEGORIES in the library.
 */
export const MULTI_VALUE_CATEGORIES = new Set(["border", "margin"]);

// Props whose class is not all they do: a size also scales padding, gap and radius, and
// skeleton and autosize set attributes or drop other classes. A class never stands in for them.
const NO_CLASS_MAP = new Set(["size", "skeleton", "autosize"]);

// Table parts are exported without their parent's name.
/** @type {Record<string, string>} */
const TABLE_PARTS = { Thead: "thead", Tbody: "tbody", Tfoot: "tfoot", Tr: "tr", Th: "th", Td: "td", Caption: "caption" };
// The part of a compound theme that takes the component's own props, in the order tried.
const ROOT_PARTS = ["main", "root", "content", "input", "popup"];

/** @param {string} s */
const lowerFirst = (s) => s[0].toLowerCase() + s.slice(1);

/**
 * @param {unknown} x
 * @returns {x is ThemeNode}
 */
const isNode = (x) => typeof x === "object" && x !== null && typeof /** @type {any} */ (x).getClasses === "function";

/**
 * The theme node behind an exported component: `Button` is `button.main`, `CardHeader`
 * is `card.header`, `ModalCloseButton` is `modal.closeButton`, `Td` is `table.td`.
 * @param {Record<string, any>} theme `defaultTheme`
 * @param {string} name
 * @returns {{ path: string, node: ThemeNode } | undefined}
 */
export function resolveThemeNode(theme, name) {
  if (TABLE_PARTS[name] && isNode(theme.table?.[TABLE_PARTS[name]])) {
    return { path: `table.${TABLE_PARTS[name]}`, node: theme.table[TABLE_PARTS[name]] };
  }
  const key = lowerFirst(name);
  const direct = theme[key];
  if (isNode(direct)) return { path: key, node: direct };
  if (direct && typeof direct === "object") {
    for (const part of ROOT_PARTS) if (isNode(direct[part])) return { path: `${key}.${part}`, node: direct[part] };
  }
  const words = name.match(/[A-Z][a-z0-9]*/g) ?? [];
  for (let i = words.length - 1; i > 0; i--) {
    const head = lowerFirst(words.slice(0, i).join(""));
    const rest = lowerFirst(words.slice(i).join(""));
    if (isNode(theme[head]?.[rest])) return { path: `${head}.${rest}`, node: theme[head][rest] };
  }
  return undefined;
}

// A class a user could write in className: no arbitrary value, no CSS variable, no variant
// other than the library's breakpoints, and not one of the library's own marker classes.
const PLAIN_CLASS = /^(?:(?:max-)?(?:mobile|tablet|desktop):)?-?[a-z][a-z0-9]*(?:-[a-z0-9.]+)*(?:\/\d+)?$/;

/** @param {string} cls */
const isPlain = (cls) => PLAIN_CLASS.test(cls) && !cls.startsWith("vane-");

/**
 * The classes of a theme node for some props, one per entry: the library returns some groups as
 * one space-separated string (`"truncate text-nowrap"`).
 * @param {ThemeNode} node
 * @param {Record<string, boolean>} props
 */
const tokensOf = (node, props) => node.getClasses(props).flatMap((entry) => entry.split(/\s+/)).filter(Boolean);

/** `w-screen` -> `wScreen`, `mobile:hidden` -> `mobileHidden` @param {string} cls */
const camel = (cls) => cls.replace(/[-:]([a-z0-9])/g, (_, c) => c.toUpperCase());

/**
 * The Tailwind class a prop adds: what `getClasses` returns with the prop on and not with it
 * off. When the prop adds several, the one its name mirrors (`truncate`, `w-screen` for
 * `wScreen`, `transition`): the library names a prop after its class. A prop that adds only
 * CSS-variable classes, or several of which none matches its name, has no class a user would
 * write, so it is left out.
 * @param {ThemeNode} node
 * @param {string} prop
 * @returns {string | undefined}
 */
function classOfProp(node, prop) {
  try {
    const off = new Set(tokensOf(node, { [prop]: false }));
    const own = tokensOf(node, { [prop]: true }).filter((cls) => !off.has(cls));
    if (own.length === 1) return isPlain(own[0]) ? own[0] : undefined;
    return own.find((cls) => isPlain(cls) && camel(cls) === prop);
  } catch {
    // A prop the node lists but cannot resolve alone: leave it out.
  }
  return undefined;
}

/**
 * Plain classes a theme node renders whatever its props: present with every prop of its
 * categories off, and still present when any one of them is turned on.
 * @param {ThemeNode} node
 * @param {string[]} props
 * @returns {string[]}
 */
function builtInClasses(node, props) {
  try {
    /** @type {Record<string, boolean>} */
    const none = Object.fromEntries(props.map((p) => [p, false]));
    let kept = new Set(tokensOf(node, none).filter(isPlain));
    for (const p of props) {
      if (!kept.size) break;
      const on = new Set(tokensOf(node, { ...none, [p]: true }));
      kept = new Set([...kept].filter((cls) => on.has(cls)));
    }
    return [...kept].sort();
  } catch {
    return [];
  }
}

/**
 * Whether a theme node sets its font size from the size prop: its classes with its defaults
 * include a `text-(length:--fs...)` class.
 * @param {ThemeNode} node
 */
function sizesText(node) {
  try {
    /** @type {Record<string, boolean>} */
    const on = {};
    for (const [k, v] of Object.entries(node.defaults ?? {})) if (v === true) on[k] = true;
    return node.getClasses(on).some((cls) => /(?:^|:)text-\(length:--fs/.test(cls));
  } catch {
    return false;
  }
}

/**
 * Whether an appearance paints the node's background, not only its text: its classes with its
 * defaults and an appearance include a `bg-` class.
 * @param {ThemeNode} node
 * @param {readonly string[]} appearances
 */
function paintsSurface(node, appearances) {
  try {
    /** @type {Record<string, boolean>} */
    const on = {};
    for (const [k, v] of Object.entries(node.defaults ?? {})) if (v === true && !appearances.includes(k)) on[k] = true;
    const appearance = appearances.find((p) => p !== "inheritAppearance");
    if (!appearance) return false;
    on[appearance] = true;
    return node.getClasses(on).some((cls) => /(?:^|:)bg-/.test(cls));
  } catch {
    return false;
  }
}

/**
 * Builds the snapshot form of the model from the loaded library module.
 * @param {Record<string, any>} ui
 * @param {string} version
 * @returns {Snapshot}
 */
export function snapshotFromLibrary(ui, version) {
  const theme = ui.defaultTheme;
  /** @type {Record<string, readonly string[]>} */
  const keys = ui.ComponentKeys;
  /** @type {Record<string, string> | undefined} */
  const renamed = ui.DeprecatedKeys;
  /** @type {Record<string, SnapshotComponent>} */
  const components = {};
  /** @type {Record<string, string>} */
  const classes = {};
  /** @type {Map<string, Set<string>>} */
  const emitted = new Map();
  for (const name of Object.keys(ui).sort()) {
    if (!/^[A-Z]/.test(name) || name === "ThemeProvider") continue;
    const found = resolveThemeNode(theme, name);
    if (!found) continue;
    const { node } = found;
    const categories = [...new Set(node.categories ?? [])].filter((c) => keys[c]);
    /** @type {Set<string>} */
    const props = new Set();
    /** @type {Set<string>} */
    const own = new Set();
    for (const category of categories) {
      for (const value of keys[category]) {
        props.add(value);
        const cls = NO_CLASS_MAP.has(category) ? undefined : classOfProp(node, value);
        if (!cls) continue;
        own.add(value);
        classes[cls] ??= value;
      }
    }
    emitted.set(name, own);
    const defaults = Object.keys(node.defaults ?? {}).filter((k) => node.defaults[k] === true && props.has(k) && !renamed?.[k]).sort();
    /** @type {SnapshotComponent} */
    const entry = { theme: found.path, defaults, categories };
    if (sizesText(node)) entry.text = true;
    if (categories.includes("appearance") && paintsSurface(node, keys.appearance)) entry.surface = true;
    const builtIn = builtInClasses(node, [...props]);
    if (builtIn.length) entry.builtIn = builtIn;
    components[name] = entry;
  }
  const withClass = new Set(Object.values(classes));
  for (const [name, comp] of Object.entries(components)) {
    const own = /** @type {Set<string>} */ (emitted.get(name));
    const noClass = comp.categories.flatMap((c) => keys[c]).filter((p) => withClass.has(p) && !own.has(p));
    if (noClass.length) comp.noClass = noClass;
  }
  return { version, keys, classes, components, ...(renamed && { renamed: { ...renamed } }) };
}

/**
 * @param {Snapshot} snap
 * @param {"installed" | "snapshot"} source
 * @returns {Model}
 */
function modelFromSnapshot(snap, source) {
  /** @type {Map<string, ComponentModel>} */
  const components = new Map();
  const renamed = new Map(Object.entries(snap.renamed ?? {}));
  for (const [name, c] of Object.entries(snap.components)) {
    /** @type {Map<string, string>} */
    const categories = new Map();
    for (const category of c.categories) for (const prop of snap.keys[category] ?? []) categories.set(prop, category);
    const noClass = new Set(c.noClass);
    /** @type {Map<string, string>} */
    const classes = new Map();
    for (const [cls, prop] of Object.entries(snap.classes)) if (categories.has(prop) && !noClass.has(prop)) classes.set(cls, prop);
    components.set(name, { theme: c.theme, defaults: new Set(c.defaults), categories, classes, sizesText: c.text === true, builtIn: new Set(c.builtIn), surface: c.surface === true, renamed });
  }
  return { version: snap.version, source, components, keys: snap.keys, newNames: snap.renamed !== undefined };
}

/** @type {Model | undefined} */
let bundled;
/** @returns {Model} */
export function snapshotModel() {
  if (!bundled) {
    const snap = JSON.parse(fs.readFileSync(new URL("./snapshot.json", import.meta.url), "utf8"));
    bundled = modelFromSnapshot(snap, "snapshot");
  }
  return bundled;
}

/** @type {Map<string, Model>} */
const byPackage = new Map();
/** @type {Map<string, string | null>} */
const packageOfDir = new Map();

/**
 * The model for a linted file: read from the copy of the library that file resolves, once per
 * installed copy, else the bundled snapshot.
 * @param {string} filename Absolute path of the linted file (or a directory to resolve from).
 * @returns {Model}
 */
export function modelFor(filename) {
  const abs = path.resolve(filename);
  const dir = path.extname(abs) ? path.dirname(abs) : abs;
  let pkg = packageOfDir.get(dir);
  if (pkg === undefined) {
    try {
      pkg = createRequire(path.join(dir, "noop.js")).resolve("@vaneui/ui/package.json");
    } catch {
      pkg = null;
    }
    packageOfDir.set(dir, pkg);
  }
  if (!pkg) return snapshotModel();
  let model = byPackage.get(pkg);
  if (!model) {
    try {
      const req = createRequire(pkg);
      const ui = req("@vaneui/ui");
      const { version } = JSON.parse(fs.readFileSync(pkg, "utf8"));
      if (!ui.defaultTheme || !ui.ComponentKeys) throw new Error("no defaultTheme");
      model = modelFromSnapshot(snapshotFromLibrary(ui, version), "installed");
    } catch {
      model = snapshotModel();
    }
    byPackage.set(pkg, model);
  }
  return model;
}

/**
 * A prop under the name the library uses now: `desktopHide` -> `laptopHide`.
 * @param {ComponentModel} comp
 * @param {string} prop
 */
export const currentName = (comp, prop) => comp.renamed.get(prop) ?? prop;

/**
 * The props of a `themeDefaults` node under their current names. As in the library, the new name of
 * a renamed prop wins over the old one.
 * @template V
 * @param {ComponentModel} comp
 * @param {Iterable<[string, V]>} entries
 * @returns {Map<string, V>}
 */
export function currentProps(comp, entries) {
  const given = new Map(entries);
  return new Map([...given].filter(([prop]) => currentName(comp, prop) === prop || !given.has(currentName(comp, prop))).map(([prop, v]) => [currentName(comp, prop), v]));
}

/**
 * Applies the app's ThemeProvider `themeDefaults` (from `settings.vaneui.themeDefaults`)
 * to a component's defaults: a prop set to true replaces the default of its category,
 * a prop set to false is no longer a default.
 * @param {ComponentModel} comp
 * @param {unknown} themeDefaults
 * @returns {Set<string>}
 */
export function defaultsWith(comp, themeDefaults) {
  if (!themeDefaults || typeof themeDefaults !== "object") return comp.defaults;
  // Same paths as ThemeProvider: `badge` for a flat theme, `button.main` or `card.header`
  // for a part of a compound one.
  /** @type {any} */
  let node = themeDefaults;
  for (const part of comp.theme.split(".")) node = node?.[part];
  if (!node || typeof node !== "object") return comp.defaults;
  const out = new Set(comp.defaults);
  for (const [prop, on] of currentProps(comp, Object.entries(node))) {
    if (typeof on !== "boolean" || !comp.categories.has(prop)) continue;
    if (on) {
      const category = comp.categories.get(prop);
      if (!MULTI_VALUE_CATEGORIES.has(/** @type {string} */ (category))) {
        for (const d of out) if (comp.categories.get(d) === category) out.delete(d);
      }
      out.add(prop);
    } else out.delete(prop);
  }
  return out;
}
