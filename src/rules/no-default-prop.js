import { attrName, attributes, componentOf, defaultsOf, docs, forElements, hasSpread, isTrue, removeAttribute } from "./util.js";

const CARD_PARTS = new Set(["CardHeader", "CardBody", "CardFooter"]);

/**
 * Whether a Card's children may include CardHeader, CardBody or CardFooter. With a part inside,
 * an explicit padding keeps the Card's own inset (the Card drops it otherwise), so the prop is
 * not a repeat. A child the rule cannot see into (a variable, your own component) may be a part.
 * @param {any} element
 * @param {import("./util.js").FileInfo} info
 */
function mayHoldCardParts(element, info) {
  /** @param {any} node @returns {boolean} */
  const check = (node) => {
    if (!node || typeof node !== "object") return false;
    switch (node.type) {
      case "JSXText":
      case "JSXEmptyExpression":
      case "Literal":
      case "TemplateLiteral":
        return false;
      case "JSXElement": {
        const name = componentOf(info, node.openingElement);
        if (name) return CARD_PARTS.has(name);
        // An HTML element is never a part; your own component may render one.
        return node.openingElement.name.type !== "JSXIdentifier" || !/^[a-z]/.test(node.openingElement.name.name);
      }
      case "JSXFragment":
        return node.children.some(check);
      case "JSXExpressionContainer":
        return check(node.expression);
      case "ConditionalExpression":
        return check(node.consequent) || check(node.alternate);
      case "LogicalExpression":
        return check(node.right);
      case "CallExpression": {
        // items.map((item) => <X />): look at what the callback returns.
        const fn = node.arguments[0];
        const isMap = node.callee.type === "MemberExpression" && !node.callee.computed && node.callee.property.name === "map";
        if (!isMap || !fn || (fn.type !== "ArrowFunctionExpression" && fn.type !== "FunctionExpression")) return true;
        if (fn.body.type !== "BlockStatement") return check(fn.body);
        const returns = fn.body.body.filter((/** @type {any} */ st) => st.type === "ReturnStatement");
        return !returns.length || returns.some((/** @type {any} */ st) => check(st.argument));
      }
      default:
        return true;
    }
  };
  return element.children.some(check);
}

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "suggestion",
    fixable: "code",
    docs: { description: "Do not repeat a prop that is already the component's default", url: docs("no-default-prop") },
    schema: [],
    messages: {
      isDefault: "Remove the {{prop}} prop: it is already the default for <{{name}}>, so it changes nothing.",
      fromParent: "Remove the {{prop}} prop: <{{name}}> already takes {{prop}} from the <{{parent}}> around it, so it changes nothing.",
    },
  },
  create(context) {
    return forElements(context, ({ opening, element, name, comp, info }) => {
      // A spread may bring another prop of the same category, which this one overrides.
      if (hasSpread(opening)) return;
      const props = attributes(opening);
      const isDefault = defaultsOf(context, comp, info, element);
      const repeated = props.filter((attr) => {
        const prop = attrName(attr);
        if (!isTrue(attr) || !isDefault(prop)) return false;
        if (name === "Card" && prop === "padding" && mayHoldCardParts(element, info)) return false;
        const category = comp.categories.get(prop);
        // With another prop of the category set, this is a conflict, not a repeat.
        return !props.some((p) => p !== attr && comp.categories.get(attrName(p)) === category);
      });
      // One fix removes every repeated default, so a single pass of --fix cleans the element.
      /** @type {import("eslint").Rule.ReportFixer} */
      const fix = (fixer) => repeated.map((attr) => /** @type {import("eslint").Rule.Fix} */ (removeAttribute(context, attr)(fixer)));
      for (const attr of repeated) {
        const prop = attrName(attr);
        const parent = isDefault.from(prop);
        context.report({ node: attr, messageId: parent ? "fromParent" : "isDefault", data: { prop, name, parent: parent ?? "" }, fix });
      }
    });
  },
};
