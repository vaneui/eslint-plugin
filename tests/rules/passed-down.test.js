// no-default-prop with parents that hand their size (or more) to the components inside them: a
// Field or a Label to its form controls, a RadioGroup to its Radios, an AvatarGroup to its
// Avatars, a SegmentedControl to its segments, an Accordion to its items. The child's own prop
// wins, so a prop there that matches what it would get is the repeat.

import path from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "../helpers.js";

const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "fixtures");
const passers = path.join(fixtures, "passers", "src");
const global = path.join(fixtures, "passers-global", "src");

const imports =
  "Field, Input, Label, Checkbox, Switch, RadioGroup, Radio, AvatarGroup, Avatar, SegmentedControl, SegmentedControlItem, Accordion, AccordionItem, ThemeProvider, Row";

run("no-default-prop", imports, {
  valid: [
    // The child keeps its own size against the parent's.
    '<Field lg label="Email"><Input sm /></Field>',
    "<Label lg>Agree <Checkbox md /></Label>",
    '<RadioGroup lg><Radio md value="a" /></RadioGroup>',
    "<AvatarGroup lg><Avatar md /></AvatarGroup>",
    '<SegmentedControl lg accent aria-label="x"><SegmentedControlItem sm primary value="a">A</SegmentedControlItem></SegmentedControl>',
    '<Accordion lg><AccordionItem md title="x">y</AccordionItem></Accordion>',
    // A Label passes its own default (sm), not the Checkbox's (md).
    "<Label row>Agree <Checkbox md /></Label>",
    // A Label in a Field passes the Field's size.
    '<Field lg label="x"><Label row><Switch md /></Label></Field>',
    // What the parent passes cannot be read.
    '<Field {...props}><Input sm /></Field>',
    '<Field lg={big} label="x"><Input sm /></Field>',
    // A ThemeProvider changed the parent's size.
    '<ThemeProvider themeDefaults={{ field: { main: { lg: true } } }}><Field label="x"><Input sm /></Field></ThemeProvider>',
    // A ThemeProvider made the Accordion large, and its items with it.
    '<ThemeProvider themeDefaults={{ accordion: { main: { lg: true } } }}><Accordion><AccordionItem md title="x">y</AccordionItem></Accordion></ThemeProvider>',
    // A parent elsewhere that wraps whatever it is given, or a component of this file.
    '<><Field lg label="x">{children}</Field><Input sm aria-label="y" /></>',
    'function Email() { return <Input sm aria-label="e" />; }\n<Field lg label="x"><Email /></Field>',
    // A parent in another file that imports this one.
    { code: '<Row><Input sm aria-label="e" /></Row>', filename: path.join(passers, "email.tsx") },
    // A parent anywhere that passes a size other than the child's own.
    { code: "<Row><Checkbox md /></Row>", filename: path.join(global, "anywhere.tsx") },
    // The same parent hands down sm, which the Checkbox does not have of its own.
    { code: "<Row><Checkbox sm /></Row>", filename: path.join(global, "anywhere.tsx") },
    // Parents that may wrap the Input hand down different sizes, or one that cannot be read.
    'function A({ children }) { return <Label lg>{children}</Label>; }\nfunction B({ children }) { return <Label row>{children}</Label>; }\n<Input sm aria-label="x" />',
    'function A({ children, big }) { return <Label sm={big}>{children}</Label>; }\n<Input sm aria-label="x" />',
  ],
  invalid: [
    {
      code: '<Field lg label="Email"><Input lg /></Field>',
      output: '<Field lg label="Email"><Input /></Field>',
      errors: [{ messageId: "fromParent", data: { prop: "lg", name: "Input", parent: "Field" } }],
    },
    { code: "<Label row>Agree <Checkbox sm /></Label>", output: "<Label row>Agree <Checkbox /></Label>", errors: [{ messageId: "fromParent", data: { prop: "sm", name: "Checkbox", parent: "Label" } }] },
    { code: '<Field lg label="x"><Label row><Switch lg /></Label></Field>', output: '<Field lg label="x"><Label row><Switch /></Label></Field>', errors: [{ messageId: "fromParent" }] },
    { code: '<RadioGroup lg><Radio lg value="a" /></RadioGroup>', output: '<RadioGroup lg><Radio value="a" /></RadioGroup>', errors: [{ messageId: "fromParent", data: { prop: "lg", name: "Radio", parent: "RadioGroup" } }] },
    // A RadioGroup passes only a size set on it.
    { code: '<RadioGroup><Radio md value="a" /></RadioGroup>', output: '<RadioGroup><Radio value="a" /></RadioGroup>', errors: [{ messageId: "isDefault" }] },
    { code: "<AvatarGroup><Avatar md /></AvatarGroup>", output: "<AvatarGroup><Avatar /></AvatarGroup>", errors: [{ messageId: "fromParent", data: { prop: "md", name: "Avatar", parent: "AvatarGroup" } }] },
    {
      code: '<SegmentedControl accent aria-label="x"><SegmentedControlItem accent sm value="a">A</SegmentedControlItem></SegmentedControl>',
      output: '<SegmentedControl accent aria-label="x"><SegmentedControlItem value="a">A</SegmentedControlItem></SegmentedControl>',
      errors: [{ messageId: "fromParent", data: { prop: "accent", name: "SegmentedControlItem", parent: "SegmentedControl" } }, { messageId: "isDefault" }],
    },
    // An Accordion passes only a size set on it (or one a ThemeProvider changed).
    { code: '<Accordion><AccordionItem md title="x">y</AccordionItem></Accordion>', output: '<Accordion><AccordionItem title="x">y</AccordionItem></Accordion>', errors: [{ messageId: "isDefault" }] },
    { code: '<Accordion lg><AccordionItem lg title="x">y</AccordionItem></Accordion>', output: '<Accordion lg><AccordionItem title="x">y</AccordionItem></Accordion>', errors: [{ messageId: "fromParent" }] },
    {
      code: '<ThemeProvider themeDefaults={{ accordion: { main: { lg: true } } }}><Accordion><AccordionItem lg title="x">y</AccordionItem></Accordion></ThemeProvider>',
      output: '<ThemeProvider themeDefaults={{ accordion: { main: { lg: true } } }}><Accordion><AccordionItem title="x">y</AccordionItem></Accordion></ThemeProvider>',
      errors: [{ messageId: "fromParent", data: { prop: "lg", name: "AccordionItem", parent: "Accordion" } }],
    },
    // A parent hands its size only to the components that take it: an Avatar ignores a Label.
    { code: "<Label lg>Owner <Avatar md /></Label>", output: "<Label lg>Owner <Avatar /></Label>", errors: [{ messageId: "isDefault", data: { prop: "md", name: "Avatar" } }] },
    // A Field elsewhere in the file that wraps only its own elements does not reach this one.
    { code: '<><Field lg label="x"><Input /></Field><Input sm aria-label="y" /></>', output: '<><Field lg label="x"><Input /></Field><Input aria-label="y" /></>', errors: [{ messageId: "isDefault" }] },
    // A Field in another file reaches only the files that file imports.
    { code: '<Row><Input sm aria-label="s" /></Row>', output: '<Row><Input aria-label="s" /></Row>', filename: path.join(passers, "other.tsx"), errors: [{ messageId: "isDefault" }] },
    // Labels anywhere (one sm by default, one with sm set) hand down sm, the Input's own size:
    // the prop repeats it whether a Label wraps the Input or not.
    { code: "<Row><Input sm /></Row>", output: "<Row><Input /></Row>", filename: path.join(global, "anywhere.tsx"), errors: [{ messageId: "isDefault", data: { prop: "sm", name: "Input" } }] },
    // A Field anywhere may wrap this Label and hand it sm, which the Label has anyway.
    { code: "<Label row>Agree <Checkbox sm /></Label>", output: "<Label row>Agree <Checkbox /></Label>", filename: path.join(global, "anywhere.tsx"), errors: [{ messageId: "fromParent", data: { prop: "sm", name: "Checkbox", parent: "Label" } }] },
    {
      code: '<SegmentedControl sm aria-label="View"><SegmentedControlItem value="a">A</SegmentedControlItem></SegmentedControl>',
      output: '<SegmentedControl aria-label="View"><SegmentedControlItem value="a">A</SegmentedControlItem></SegmentedControl>',
      filename: path.join(global, "anywhere.tsx"),
      errors: [{ messageId: "isDefault", data: { prop: "sm", name: "SegmentedControl" } }],
    },
  ],
});
