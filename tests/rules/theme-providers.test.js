// no-default-prop and prefer-prop with ThemeProviders: a provider around the element in the same
// file sets its defaults exactly; a provider that may wrap it elsewhere in the project (one that
// renders children or other props, or one in a file that imports it) makes the settings it
// changes uncertain; a provider the rules cannot read makes every default uncertain, unless
// settings.vaneui.themeDefaults declares the app's defaults.

import path from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "../helpers.js";

const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "fixtures", "providers");
/** A file in a fixture project whose ThemeProvider lives in another file. */
const inProject = (/** @type {string} */ name) => path.join(fixtures, name, "src", "case.tsx");

const md = "{{ button: { main: { md: true } } }}";

run("no-default-prop", "Button, Badge, Card, ThemeProvider", {
  valid: [
    // Around the element in the same file: inside, md is the default and sm is not.
    `<ThemeProvider themeDefaults=${md}><Button sm>x</Button></ThemeProvider>`,
    // Through a const, with a type annotation, `as const` or `satisfies`.
    `const d: ThemeDefaults = { button: { main: { md: true } } };\n<ThemeProvider themeDefaults={d}><Button sm>x</Button></ThemeProvider>`,
    `const d = { button: { main: { md: true } } } as const;\n<ThemeProvider themeDefaults={d}><Button sm>x</Button></ThemeProvider>`,
    `const d = { button: { main: { md: true } } } satisfies ThemeDefaults;\n<ThemeProvider themeDefaults={d}><Button sm>x</Button></ThemeProvider>`,
    // A member of a const object.
    `const themes = { app: { button: { main: { md: true } } } };\n<ThemeProvider themeDefaults={themes.app}><Button sm>x</Button></ThemeProvider>`,
    // Nested providers add up.
    `<ThemeProvider themeDefaults=${md}><ThemeProvider themeDefaults={{ badge: { success: true } }}><Button sm>x</Button></ThemeProvider></ThemeProvider>`,
    // "replace" starts again from the library: md is no longer a default inside.
    `<ThemeProvider themeDefaults=${md}><ThemeProvider mergeStrategy="replace"><Button md>x</Button></ThemeProvider></ThemeProvider>`,
    // Values the rules cannot read: any default may have changed.
    "<ThemeProvider themeDefaults={theme.defaults}><Button sm>x</Button></ThemeProvider>",
    "<ThemeProvider themeDefaults={makeDefaults()}><Button sm>x</Button></ThemeProvider>",
    "<ThemeProvider themeDefaults={{ ...base }}><Button sm>x</Button></ThemeProvider>",
    "<ThemeProvider themeOverride={tweak}><Button sm>x</Button></ThemeProvider>",
    "<ThemeProvider theme={theme}><Button sm>x</Button></ThemeProvider>",
    "<ThemeProvider {...props}><Button sm>x</Button></ThemeProvider>",
    "<ThemeProvider mergeStrategy={strategy}><Button sm>x</Button></ThemeProvider>",
    // A value the rules cannot read for one prop leaves that prop's setting uncertain.
    "<ThemeProvider themeDefaults={{ button: { main: { md: isMd } } }}><Button sm>x</Button></ThemeProvider>",
    // A const that is bound twice, or a parameter of the same name, is not read.
    `const d = { badge: { success: true } };\nfunction F({ d }) { return <ThemeProvider themeDefaults={d}><Button sm>x</Button></ThemeProvider>; }`,
    // A provider elsewhere in the file may wrap this element at runtime (through children).
    `<><ThemeProvider themeDefaults=${md}>{children}</ThemeProvider><Button sm>x</Button></>`,
    "<><ThemeProvider themeOverride={tweak}>{children}</ThemeProvider><Badge secondary>x</Badge></>",
    // ...or through anything else the component around it was given.
    `function F({ children }) { return <ThemeProvider themeDefaults=${md}><Card>{children}</Card></ThemeProvider>; }\n<Button sm>x</Button>`,
    `function F(props) { return <ThemeProvider themeDefaults=${md}>{props.children}</ThemeProvider>; }\n<Button sm>x</Button>`,
    `function F({ items }) { return <ThemeProvider themeDefaults=${md}>{items.map((i) => i.node)}</ThemeProvider>; }\n<Button sm>x</Button>`,
    `const Shell = (p) => p.aside;\nfunction F({ aside }) { return <ThemeProvider themeDefaults=${md}><Shell aside={aside} /></ThemeProvider>; }\n<Button sm>x</Button>`,
    `function F({ as: Comp }) { return <ThemeProvider themeDefaults=${md}><Comp /></ThemeProvider>; }\n<Button sm>x</Button>`,
    `function F({ page }) { const body = page; return <ThemeProvider themeDefaults=${md}>{ready && body}</ThemeProvider>; }\n<Button sm>x</Button>`,
    `class F { render() { return <ThemeProvider themeDefaults=${md}>{this.props.children}</ThemeProvider>; } }\n<Button sm>x</Button>`,
    // A themeOverride that does more than return the theme.
    "<><ThemeProvider themeOverride={(t) => ({ ...t })}>{children}</ThemeProvider><Badge secondary>x</Badge></>",
    "<><ThemeProvider themeOverride={(t, u) => u}>{children}</ThemeProvider><Badge secondary>x</Badge></>",
    // A renamed ThemeProvider, and a wrapper component that takes themeDefaults.
    { code: 'import { ThemeProvider as TP } from "@vaneui/ui";\n<TP theme={t}><Button sm>x</Button></TP>' },
    `<AppTheme themeDefaults=${md}><Button sm>x</Button></AppTheme>`,
    // A provider in another file of the project, found by the project scan.
    { code: "<Button sm>x</Button>", filename: inProject("root-literal") },
    // ...or one that wraps only its own elements, in a file that imports this one.
    { code: "<Button sm>x</Button>", filename: path.join(fixtures, "scoped", "src", "page.tsx") },
    { code: "<Button md>x</Button>", filename: inProject("root-literal") },
    { code: "<Badge secondary>x</Badge>", filename: inProject("root-literal") },
    // ...imported through a path alias and a re-export, with a spread inside.
    { code: "<Button outline>x</Button>", filename: inProject("imported") },
    { code: "<Card noShadow>x</Card>", filename: inProject("imported") },
    // ...or one the rules cannot read.
    { code: "<Button sm>x</Button>", filename: inProject("runtime") },
    { code: "<Badge pill>x</Badge>", filename: inProject("runtime") },
    // A provider that renders a component (or calls a function) of its own file may wrap the
    // elements written there.
    `function Toolbar() { return <Button sm>x</Button>; }\nexport const Page = () => <ThemeProvider themeDefaults=${md}><Toolbar /></ThemeProvider>;`,
    `function rows() { return <Button sm>x</Button>; }\nexport const Page = () => <ThemeProvider themeDefaults=${md}>{rows()}</ThemeProvider>;`,
    `const Parts = { Bar: () => <Button sm>x</Button> };\nexport const Page = () => <ThemeProvider themeDefaults=${md}><Parts.Bar /></ThemeProvider>;`,
    // Declared defaults that differ from what a provider sets leave the setting uncertain.
    { code: "<Button md>x</Button>", filename: inProject("root-literal"), settings: { vaneui: { themeDefaults: { button: { main: { lg: true } } } } } },
  ],
  invalid: [
    // Inside a provider, its own defaults repeat.
    { code: `<ThemeProvider themeDefaults=${md}><Button md>x</Button></ThemeProvider>`, output: `<ThemeProvider themeDefaults=${md}><Button>x</Button></ThemeProvider>`, errors: [{ messageId: "isDefault", data: { prop: "md", name: "Button" } }] },
    { code: `const d = { button: { main: { md: true } } };\n<ThemeProvider themeDefaults={d}><Button md>x</Button></ThemeProvider>`, output: `const d = { button: { main: { md: true } } };\n<ThemeProvider themeDefaults={d}><Button>x</Button></ThemeProvider>`, errors: 1 },
    // A setting the provider does not change is still the library's default.
    { code: `<ThemeProvider themeDefaults=${md}><Button primary>x</Button></ThemeProvider>`, output: `<ThemeProvider themeDefaults=${md}><Button>x</Button></ThemeProvider>`, errors: 1 },
    { code: "<ThemeProvider themeDefaults={{ button: { main: { md: isMd } } }}><Button primary>x</Button></ThemeProvider>", output: "<ThemeProvider themeDefaults={{ button: { main: { md: isMd } } }}><Button>x</Button></ThemeProvider>", errors: 1 },
    // "replace" brings back the library's defaults.
    { code: `<ThemeProvider themeDefaults=${md}><ThemeProvider mergeStrategy="replace"><Button sm>x</Button></ThemeProvider></ThemeProvider>`, output: `<ThemeProvider themeDefaults=${md}><ThemeProvider mergeStrategy="replace"><Button>x</Button></ThemeProvider></ThemeProvider>`, errors: 1 },
    // A provider elsewhere that changes another component leaves this one alone.
    { code: "<><ThemeProvider themeDefaults={{ badge: { success: true } }}>{children}</ThemeProvider><Button sm>x</Button></>", output: "<><ThemeProvider themeDefaults={{ badge: { success: true } }}>{children}</ThemeProvider><Button>x</Button></>", errors: 1 },
    // A provider elsewhere in the file that wraps only elements written there.
    { code: `<><ThemeProvider themeDefaults=${md}><Button>in</Button></ThemeProvider><Button sm>x</Button></>`, output: `<><ThemeProvider themeDefaults=${md}><Button>in</Button></ThemeProvider><Button>x</Button></>`, errors: 1 },
    {
      code: `const items = ["a"];\nfunction F() { const [n] = useState(0); return <ThemeProvider themeDefaults=${md}>{items.map((i) => <Badge key={i}>{i} {n > 1 ? "s" : ""}</Badge>)}</ThemeProvider>; }\n<Button sm>x</Button>`,
      output: `const items = ["a"];\nfunction F() { const [n] = useState(0); return <ThemeProvider themeDefaults=${md}>{items.map((i) => <Badge key={i}>{i} {n > 1 ? "s" : ""}</Badge>)}</ThemeProvider>; }\n<Button>x</Button>`,
      errors: 1,
    },
    // Attributes that never carry elements, such as className and handlers, keep it scoped.
    {
      code: `function F({ tone, onPick }) { return <ThemeProvider themeDefaults=${md}><Card className={tone} onClick={onPick} aria-label={tone} /></ThemeProvider>; }\n<Button sm>x</Button>`,
      output: `function F({ tone, onPick }) { return <ThemeProvider themeDefaults=${md}><Card className={tone} onClick={onPick} aria-label={tone} /></ThemeProvider>; }\n<Button>x</Button>`,
      errors: 1,
    },
    // A themeOverride that returns the theme unchanged changes nothing.
    { code: "<><ThemeProvider themeOverride={(t) => t}>{children}</ThemeProvider><Badge secondary>x</Badge></>", output: "<><ThemeProvider themeOverride={(t) => t}>{children}</ThemeProvider><Badge>x</Badge></>", errors: 1 },
    { code: "function keep(theme) { return theme; }\n<><ThemeProvider themeOverride={keep}>{children}</ThemeProvider><Badge secondary>x</Badge></>", output: "function keep(theme) { return theme; }\n<><ThemeProvider themeOverride={keep}>{children}</ThemeProvider><Badge>x</Badge></>", errors: 1 },
    // Other files: providers in tests, providers that wrap only their own file, and an override
    // that changes nothing leave this file's defaults alone.
    { code: "<Badge secondary>x</Badge>", output: "<Badge>x</Badge>", filename: path.join(fixtures, "scoped", "src", "page.tsx"), errors: 1 },
    // A flat value on a component with parts does nothing at runtime (button.main is the node).
    { code: "<><ThemeProvider themeDefaults={{ button: { md: true } }}>{children}</ThemeProvider><Button sm>x</Button></>", output: "<><ThemeProvider themeDefaults={{ button: { md: true } }}>{children}</ThemeProvider><Button>x</Button></>", errors: 1 },
    // Other files: what no provider changes is still reported.
    { code: "<Button primary>x</Button>", output: "<Button>x</Button>", filename: inProject("root-literal"), errors: 1 },
    { code: "<Badge pill>x</Badge>", output: "<Badge>x</Badge>", filename: inProject("root-literal"), errors: 1 },
    { code: "<Button sm>x</Button>", output: "<Button>x</Button>", filename: inProject("imported"), errors: 1 },
    // The spread in the imported value is read: it changes the Card's shadow, not its padding.
    { code: "<Card padding>x</Card>", output: "<Card>x</Card>", filename: inProject("imported"), errors: 1 },
    // Declared defaults: a provider that says the same adds no doubt, and providers the rules
    // cannot read are left to the declaration.
    { code: "<Button md>x</Button>", output: "<Button>x</Button>", filename: inProject("root-literal"), settings: { vaneui: { themeDefaults: { button: { main: { md: true } }, badge: { success: true } } } }, errors: 1 },
    { code: "<Button sm>x</Button>", output: "<Button>x</Button>", filename: inProject("runtime"), settings: { vaneui: { themeDefaults: {} } }, errors: 1 },
    { code: "<><ThemeProvider themeOverride={tweak}>{children}</ThemeProvider><Badge secondary>x</Badge></>", output: "<><ThemeProvider themeOverride={tweak}>{children}</ThemeProvider><Badge>x</Badge></>", settings: { vaneui: { themeDefaults: {} } }, errors: 1 },
  ],
});

run("prefer-prop", "Button, ThemeProvider", {
  valid: [],
  invalid: [
    // fontMedium is the library default...
    { code: '<Button className="font-medium">x</Button>', output: "<Button>x</Button>", errors: [{ messageId: "isDefault" }] },
    // ...but not inside a provider that makes Buttons bold: the class becomes the prop.
    {
      code: '<ThemeProvider themeDefaults={{ button: { main: { fontBold: true } } }}><Button className="font-medium">x</Button></ThemeProvider>',
      output: "<ThemeProvider themeDefaults={{ button: { main: { fontBold: true } } }}><Button fontMedium>x</Button></ThemeProvider>",
      errors: [{ messageId: "useProp" }],
    },
    // ...nor when a provider elsewhere may.
    { code: '<Button className="font-medium">x</Button>', output: "<Button fontMedium>x</Button>", filename: inProject("runtime"), errors: [{ messageId: "useProp" }] },
  ],
});
