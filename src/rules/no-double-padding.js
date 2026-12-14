import { PADDED, attrName, attributes, childElements, classTokens, componentOf, docs, enclosingElements, forElements, has } from "./util.js";

const CARD_PART = /^Card(?:Header|Body|Footer)$/;
const BOX = /^(?:filled|border(?:[TBLRXY]|Start|End)?)$/;
// Classes that draw a box: a border, a background or a shadow.
const BOX_CLASS = /^(?:[a-z0-9-]+:)*(?:border(?:-[tblrxyse])?(?:-\d+|-\[[^\]]+\])?|bg-(?!transparent$|none$).+|shadow(?:-(?:xs|sm|md|lg|xl|2xl|\[[^\]]+\]))?|ring(?:-\d+)?)$/;

/** @param {import("./util.js").Attribute} a `prop={false}` */
const isFalse = (a) => a.value?.type === "JSXExpressionContainer" && a.value.expression.type === "Literal" && a.value.expression.value === false;

/**
 * Whether an element draws a box of its own (or may): `filled`, a border prop, or a border,
 * background or shadow class. Padding inside a box is not a second indent.
 * @param {import("./util.js").Opening} opening
 */
const isBox = (opening) =>
  attributes(opening).some((a) => BOX.test(attrName(a)) && !isFalse(a)) || classTokens(opening).tokens.some((t) => BOX_CLASS.test(t));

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
    return forElements(context, ({ opening, element, name, info }) => {
      // A Stack that is a box itself (filled, bordered) pads its own surface.
      if (name !== "Stack" || has(opening, "noPadding") || isBox(opening)) return;
      for (const outer of enclosingElements(element)) {
        const surface = componentOf(info, outer.openingElement);
        if (!surface) continue;
        if (!PADDED.has(surface)) {
          // A filled or bordered box in between (or one that may be): the Stack pads that box.
          if (isBox(outer.openingElement)) return;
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
