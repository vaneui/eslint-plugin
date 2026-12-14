import { PADDED, attrName, attribute, attributes, childElements, classTokens, componentOf, docs, enclosingElements, forElements, has, isTrue } from "./util.js";

const CARD_PART = /^Card(?:Header|Body|Footer)$/;
const BOX = /^(?:filled|border(?:[TBLRXY]|Start|End)?)$/;
// Classes that draw a box: a border, a background or a shadow.
const BOX_CLASS = /^(?:[a-z0-9-]+:)*(?:border(?:-[tblrxyse])?(?:-\d+|-\[[^\]]+\])?|bg-(?!transparent$|none$).+|shadow(?:-(?:xs|sm|md|lg|xl|2xl|\[[^\]]+\]))?|ring(?:-\d+)?)$/;

/** @param {import("./util.js").Attribute} a `prop={false}` */
const isFalse = (a) => a.value?.type === "JSXExpressionContainer" && a.value.expression.type === "Literal" && a.value.expression.value === false;

/** @param {import("./util.js").Opening} opening @param {string} name `ghost`, `transparent`: certainly on */
const certainly = (opening, name) => {
  const a = attribute(opening, name);
  return a !== undefined && isTrue(a);
};

/**
 * Whether an element draws a box of its own (or may): `filled`, a border prop, an appearance on
 * a component whose appearance paints its background (`<Container warning>` is tinted), or a
 * border, background or shadow class. Padding inside a box is not a second indent.
 * @param {import("./util.js").Opening} opening
 * @param {import("../model.js").ComponentModel | undefined} comp
 */
const isBox = (opening, comp) =>
  attributes(opening).some((a) => BOX.test(attrName(a)) && !isFalse(a)) ||
  (comp?.surface === true &&
    !certainly(opening, "ghost") &&
    !certainly(opening, "transparent") &&
    attributes(opening).some((a) => attrName(a) !== "inheritAppearance" && comp.categories.get(attrName(a)) === "appearance" && !isFalse(a))) ||
  classTokens(opening).tokens.some((t) => BOX_CLASS.test(t));

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "suggestion",
    docs: { description: "No padded Stack inside a padded Card, Stack or Card or Modal part", url: docs("no-double-padding") },
    schema: [],
    messages: {
      double:
        "This <Stack> adds its own padding inside a <{{surface}}> that is already padded, so the content is indented twice and gets narrow on phones. Use <Col>: the same layout without padding.",
    },
  },
  create(context) {
    return forElements(context, ({ opening, element, name, comp, info }) => {
      // A Stack that is a box itself (filled, bordered, tinted) pads its own surface.
      if (name !== "Stack" || has(opening, "noPadding") || isBox(opening, comp)) return;
      for (const outer of enclosingElements(element)) {
        const surface = componentOf(info, outer.openingElement);
        if (!surface) continue;
        if (!PADDED.has(surface)) {
          // A filled, bordered or tinted box in between (or one that may be): the Stack pads that box.
          if (isBox(outer.openingElement, info.model.components.get(surface))) return;
          continue;
        }
        const padded =
          !has(outer.openingElement, "noPadding") &&
          !(surface === "Card" && childElements(outer).some((k) => CARD_PART.test(componentOf(info, k.openingElement) ?? "")));
        if (padded) context.report({ node: opening, messageId: "double", data: { surface } });
        // Only the nearest padded surface counts.
        return;
      }
    });
  },
};
