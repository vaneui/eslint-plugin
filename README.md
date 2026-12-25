<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/readme-banner-dark.png">
  <img alt="VaneUI ESLint plugin: lint rules that know VaneUI props. On the left, component code with four lines marked; on the right, the lint report for them: a Tailwind class that has a prop and a repeated default (both fixed by --fix), paddingX with paddingY where only one applies, and an IconButton without a name." src=".github/assets/readme-banner-light.png">
</picture>

# @vaneui/eslint-plugin

[![npm version](https://img.shields.io/npm/v/%40vaneui/eslint-plugin.svg?style=flat)](https://www.npmjs.com/package/@vaneui/eslint-plugin)
[![tests](https://img.shields.io/github/actions/workflow/status/vaneui/eslint-plugin/npm-publish.yml?branch=main&label=tests&style=flat)](https://github.com/vaneui/eslint-plugin/actions/workflows/npm-publish.yml)
[![license](https://img.shields.io/badge/license-MIT-blue.svg?style=flat)](https://github.com/vaneui/eslint-plugin/blob/main/LICENSE)
[![ESLint 9+](https://img.shields.io/badge/ESLint-9%2B-4b32c3.svg?style=flat)](https://eslint.org/)
[![Oxlint](https://img.shields.io/badge/Oxlint-JS%20plugin-blue.svg?style=flat)](https://oxc.rs/docs/guide/usage/linter/js-plugins)
[![VaneUI](https://img.shields.io/npm/v/%40vaneui/ui.svg?style=flat&label=%40vaneui%2Fui)](https://www.npmjs.com/package/@vaneui/ui)

Lint rules for code that uses [`@vaneui/ui`](https://vaneui.com): a Tailwind class where a boolean prop exists, a prop that repeats a default, two props of one category where only one applies, and the layout and accessibility mistakes that are easy to miss in review. Most reports fix themselves with `--fix`.

The rules read the `@vaneui/ui` your project has installed: its components, their defaults, prop categories and the classes each prop emits. A new release of the library needs no new release of the plugin. Without an installed copy, the rules use the data of the release the plugin was published with.

The same rules run in ESLint (9 and later, flat config) and in Oxlint as a JS plugin. They also help coding agents: the messages name the prop to use, so an agent can fix its own code in one round.

**[VaneUI docs](https://vaneui.com/docs)** · **[Installation](https://vaneui.com/docs/getting-started/installation)** · **[vaneui.com](https://vaneui.com)** · **[hello@vaneui.com](mailto:hello@vaneui.com)**

## Installation

```bash
npm install --save-dev @vaneui/eslint-plugin
```

### ESLint

```js
// eslint.config.js
import vaneui from "@vaneui/eslint-plugin";

export default [
  // ...your other configs, with a parser for JSX or TSX
  vaneui.configs.recommended,
];
```

`recommended` reports the style rules as warnings and the bugs as errors. `strict` reports all of them as errors. To pick rules one by one, register the plugin and set them yourself:

```js
import vaneui from "@vaneui/eslint-plugin";

export default [
  {
    plugins: { "@vaneui": vaneui },
    rules: {
      "@vaneui/prefer-prop": "error",
      "@vaneui/no-conflicting-props": "error",
    },
  },
];
```

### Oxlint

```jsonc
// .oxlintrc.json
{
  "jsPlugins": ["@vaneui/eslint-plugin"],
  "rules": {
    "@vaneui/prefer-prop": "warn",
    "@vaneui/no-default-prop": "warn",
    "@vaneui/no-conflicting-props": "error",
    "@vaneui/accessible-name": "error"
  }
}
```

Oxlint JS plugins are in alpha. `oxlint --fix` applies the same fixes as ESLint.

## What it reports

```tsx
// Before
<Card className="min-w-0 flex-1">
  <Row paddingX paddingY itemsCenter>
    <Text className="text-lg">Revenue</Text>
    <Button sm>Export</Button>
  </Row>
</Card>
```

```text
1:7   warning  Replace the "min-w-0" class with the minW0 prop: <Card minW0>.
               @vaneui/prefer-prop
1:7   warning  Replace the "flex-1" class with the flex1 prop: <Card flex1>.
               @vaneui/prefer-prop
2:17  error    <Row paddingX paddingY>: only paddingX applies, so there is no padding
               at the top and bottom. Use padding to pad all four sides.
               @vaneui/no-conflicting-props
2:26  warning  Remove the itemsCenter prop: it is already the default for <Row>, so it
               changes nothing.  @vaneui/no-default-prop
3:11  warning  The "text-lg" class sets the font size by hand, so the padding, gap and
               corners of <Text> no longer match the text. Use a size prop instead
               (xs, sm, md, lg or xl), e.g. <Text lg>.  @vaneui/no-theme-classes
4:13  warning  Remove the sm prop: it is already the default for <Button>, so it changes
               nothing.  @vaneui/no-default-prop
```

Each message says what is wrong, what it breaks, and what to write instead.

```tsx
// After --fix, the padding suggestion and lg by hand
<Card minW0 flex1>
  <Row padding>
    <Text lg>Revenue</Text>
    <Button>Export</Button>
  </Row>
</Card>
```

## Rules

✅ in `recommended`, as a warning (⚠️) or an error (❌). 🔧 fixed by `--fix`. 💡 has an editor suggestion.

| Rule | | | Reports |
|------|---|---|---------|
| [`prefer-prop`](#prefer-prop) | ⚠️ | 🔧 | A Tailwind class that a VaneUI prop emits |
| [`no-default-prop`](#no-default-prop) | ⚠️ | 🔧 | A prop that repeats the component's default |
| [`no-conflicting-props`](#no-conflicting-props) | ❌ | 💡 | Two props of one category, where only one applies |
| [`no-theme-classes`](#no-theme-classes) | ⚠️ | | Tailwind colors, font sizes, gap, padding, corners or borders on a VaneUI component |
| [`prefer-layout-component`](#prefer-layout-component) | ⚠️ | | A plain element with flex classes, or a grid of 2 to 6 equal columns |
| [`no-double-padding`](#no-double-padding) | ⚠️ | | A padded Stack inside a padded surface |
| [`stacked-row-stretch`](#stacked-row-stretch) | ⚠️ | | A Row that stacks on small screens and shrinks its cards |
| [`field-has-control`](#field-has-control) | ❌ | | A Field with no control |
| [`accessible-name`](#accessible-name) | ❌ | | IconButton, Spinner, Progress, SegmentedControl or a field without a name |
| [`button-type`](#button-type) | ❌ | | A Button in a form without a type |
| [`no-clickable-card`](#no-clickable-card) | ❌ | | A Card with onClick that the keyboard cannot reach |
| [`no-nested-interactive`](#no-nested-interactive) | ❌ | | A link or button inside another link or button |

Only elements imported from `@vaneui/ui` (or `@vaneui/ui/<component>`) are checked, also under another name (`import { Button as B }`) or a namespace (`<V.Button>`). A component of your own named `Button` is left alone.

Some props have a new name since `@vaneui/ui` 1.17.0: `as` was `tag`, `prefix` and `suffix` were `startSection` and `endSection`, `laptopHide` was `desktopHide`. The rules read both names and suggest the new one when the installed library has it. With an older library they read and suggest the old one.

### `prefer-prop`

A class in `className` that a VaneUI prop emits on that component: `items-center`, `min-w-0`, `flex-1`, `text-center`, `rounded-full`, `max-mobile:hidden` (`mobileHide`) and about 160 others, each on the components that take its prop. The prop keeps the code shorter, and the class can fight the theme. The fix moves every such class to its prop in one step. A class that repeats the default, or a prop already set, is removed.

```tsx
<Row className="items-start flex-wrap">     // ⚠️
<Row itemsStart flexWrap>                   // ✅
```

This includes props whose class the library writes together with others: `truncate` is the `truncate` prop, `w-screen` is `wScreen`, and `mobile:hidden` (hidden from 768px up) is `mobileShow`.

A class the component always adds is reported as one to remove: `mx-auto` on a `Container`, `grid-cols-3` on a `Grid3`, `text-balance` on the titles, `aspect-square` on an `IconButton`. It changes nothing.

```tsx
<Grid3 className="grid-cols-3">               // ⚠️ Grid3 always has three columns
<PageTitle className="text-balance italic">  // ⚠️
<PageTitle italic>                            // ✅
```

No fix is offered when `className` is not a plain string (`cn(...)`, a template), when another prop of the same category is set (the class may override it on purpose), or when the class has the important mark (`!rounded-none`, `p-4!`), which may guard against something else. A class paired with a variant of the same kind (`hidden dark:block`) is left alone, since one prop cannot say both. On a `Select`, and on an `Input` with `startSection` or `endSection`, `className` goes to the wrapper around the field, so only the classes of the wrapper's props (`shrink-0`, the widths, `max-mobile:hidden`, and with `@vaneui/ui` 1.11.0 or later `flex-1`, with 1.12.1 or later `self-center` and the other `self-*` classes) are reported. Defaults follow the ThemeProviders of your app, like [`no-default-prop`](#no-default-prop).

### `no-default-prop`

A prop that is already the component's default, such as `<Button sm>`, `<Row itemsCenter>` or `<Th fontMedium>`. The defaults come from the installed library and the ThemeProviders of your app. The fix removes the prop.

```tsx
<Button sm primary outline>Save</Button>    // ⚠️
<Button>Save</Button>                       // ✅
```

A prop is reported only when no ThemeProvider can have changed that default for the element:

- A provider around the element in the same file sets its defaults: inside `<ThemeProvider themeDefaults={{ button: { main: { md: true } } }}>`, `<Button md>` is reported and `<Button sm>` is not. The value can be written inline, in a `const`, or imported from another file (also through `tsconfig` paths and re-exports). `mergeStrategy="replace"` brings back the library's defaults.
- A provider in another file that renders `children` (or anything else passed in) can wrap any component, so what it changes is never reported: with `themeDefaults={{ button: { main: { md: true } } }}` in your layout, neither `<Button sm>` nor `<Button md>` is. A provider that wraps only elements written in its own file reaches only the files that file imports.
- Providers in tests and stories (`*.test.tsx`, `*.spec.tsx`, `*.stories.tsx`, `__tests__`) never wrap the app and are skipped.
- A provider the rules cannot read (`themeOverride`, `theme`, `themeDefaults` built at runtime) can change any default, so where it may wrap the element nothing is reported. A `themeOverride` that returns the theme unchanged is ignored. To keep the checks on, declare your app's defaults in [`settings.vaneui.themeDefaults`](#settings): the rules then use them and ignore providers they cannot read.

- A provider that wraps a component written in its own file (`<ThemeProvider ...><Toolbar /></ThemeProvider>`, or a function of that file it calls) reaches the rest of its file too.

Some components hand their size (or more) to the components inside them, and the child's own prop wins over it. A prop that repeats what the parent hands down is reported, and one that differs is not:

- `Field` and `Label` give their size to the form controls inside (`Input`, `Select`, `Textarea`, `Checkbox`, `Switch`, `Radio`, `RadioGroup`, `SegmentedControl`, and a `Label` in a `Field`), the size set on them or their default (`sm`).
- `RadioGroup` gives `Radio` a size set on it, `AvatarGroup` gives `Avatar` its size, `Accordion` gives `AccordionItem` a size set on it or by a provider, and `SegmentedControl` gives its segments a size, appearance, variant or shape set on it or by a provider.

```tsx
<Label row>Agree <Checkbox sm /></Label>         // ⚠️ the Label already makes it sm
<Label row>Agree <Checkbox md /></Label>         // ✅ md keeps the Checkbox's own size
<Field lg label="Email"><Input lg /></Field>     // ⚠️
```

A parent in another file counts the same way as a provider: one that renders `children` may wrap any field of the project, and one that wraps only its own elements reaches only the files its file imports. Where such a parent may wrap the element, a prop is reported only when it repeats both what the parent hands down and the element's own default: `<Input sm>` is a repeat whether a `Label` (which hands down `sm`) wraps it or not.

A `padding` on a `Card` that holds `CardHeader`, `CardBody` or `CardFooter` (or a component of yours, which may render them) is not reported: it keeps the Card's own inset next to the parts.

### `no-conflicting-props`

Props of one category are exclusive: a component takes one size, one appearance, one variant, one padding. With two, the library's order decides which applies, not the order in the JSX, and the other is ignored. `paddingX paddingY` is the common case: only `paddingX` applies, so the element has no vertical padding. The suggestion replaces both with `padding`.

```tsx
<Text xs lg>          // ❌ only xs applies
<Row paddingX paddingY>  // ❌ no vertical padding; use padding
<Card noBorder borderT>  // ❌ noBorder wins over the side
<Card borderT borderB>   // ✅ border sides and margin sides combine
```

### `no-theme-classes`

A Tailwind color (`bg-red-500`, `text-white`), font size (`text-lg`), `gap-*`, `p-*`, corner radius (`rounded-lg`) or border (`border`, `border-t`) on a VaneUI component. These are set by the appearance, variant, size and shape props, which also scale the padding, gap and radius together and follow dark mode. Layout utilities that have no prop (`w-64`, `px-4`, `tracking-wide`) are fine. The important mark (`!p-4`) does not hide a class.

```tsx
<Button className="bg-green-600 text-white">   // ⚠️
<Button success filled>                        // ✅
<Col className="p-4">                          // ⚠️ Col has no padding by default
<Col padding>                                  // ✅
<Row className="rounded-lg border">            // ⚠️
<Row rounded border>                           // ✅
<Text className="text-(--color-text-tertiary)"> // ⚠️
<Text tertiary>                                // ✅
<Button className="p-0">                       // ⚠️
<Button noPadding>                             // ✅
```

- The library's color of an appearance in a background or text class (`bg-(--color-bg-tertiary)` on a `Row`, `text-(--color-text-tertiary)` on a `Text`) is reported with the appearance prop that sets it. A text color is reported only on components whose appearance colors nothing but the text (`Text`, `Title`, `Link`...): on a `Row` the appearance would paint a background as well. Other variables (your own, a border or ring color, a tint such as `/50`) are left alone.
- A border color is reported only on a component that draws a border from its props, and a border drawn by a class is reported once, with its color.
- `p-0` and `gap-0` are reported where the component has that spacing of its own, with `noPadding` or `noGap`. Elsewhere they change nothing a prop would.
- A class that follows another element (`group-hover:`, `peer-checked:`, `in-focus:`) is left alone: no prop can say that.

Colors are reported only on components with appearance props, so `<Overlay className="bg-black/60">` is fine. Corners are reported on components with shape props, borders on components that take the matching `border*` prop, and a class the component always adds is left to [`prefer-prop`](#prefer-prop). Font sizes are reported only where the size prop sets the text: on `Row`, `Col`, `Stack`, `Card` and the other layout boxes, the size sets the gap and padding, and `text-sm` sizes the text inside.

### `prefer-layout-component`

A `div`, `section`, `nav` or other plain element laid out with `flex`, or a `grid` of 2 to 6 equal columns (`grid-cols-3`). `Row`, `Col` and `Stack` set the direction, gap and alignment with props, and `Grid2` to `Grid6` collapse to one column on phones. Keep the element with `as="nav"`. A grid with a custom template, rows or no columns at all (layers stacked in one cell, centering) is left alone.

```tsx
<div className="flex flex-col gap-4">   // ⚠️
<Col>                                    // ✅
<div className="grid grid-cols-3">      // ⚠️
<Grid3>                                  // ✅
```

### `no-double-padding`

A `Stack` (padded by default) inside a padded `Card`, `Stack`, or a Card or Modal part. The two insets add up, and on a phone the block is narrower than its neighbours. `Col` has the same gap and no padding.

```tsx
<Card><Stack>...</Stack></Card>                           // ⚠️
<Card><Col>...</Col></Card>                               // ✅
<Stack><Col filled secondary><Stack>...</Stack></Col></Stack> // ✅ the inner Stack pads the filled box
```

A filled or bordered component between the two (`filled`, `border`, `borderT`...), a layout component with an appearance (`<Container warning>`, `<Col secondary>`: it paints a tinted surface unless it is `ghost` or `transparent`), or one that draws a box with classes (`border`, `bg-*`, `shadow`, `ring`), is a box of its own, and the Stack is its padding, so nothing is reported. Neither is a Stack that is such a box itself.

### `stacked-row-stretch`

A `Row` with `mobileStack`, `tabletStack` or `laptopStack` keeps its default `itemsCenter`, so once it stacks, the cards in it shrink to their content and center. Add `itemsStretch` to the Row, or a matching `*WFull` prop to the children. Children that are full width by default (`Field`, `Input`, `Select`, `Alert`, `Table`) are fine.

```tsx
<Row tabletStack><Card>...</Card><Card>...</Card></Row>                // ⚠️
<Row tabletStack itemsStretch><Card>...</Card><Card>...</Card></Row>   // ✅
```

### `field-has-control`

A `Field` with no `type`, no control prop (`textarea`, `select`, `checkbox`, `switch`, ...) and no child renders only its label.

```tsx
<Field label="Email" />               // ❌
<Field type="email" label="Email" />  // ✅
```

### `accessible-name`

An `IconButton` with no text, `aria-label`, `aria-labelledby` or `title`, and a `Spinner` or `Progress` without `aria-label`: screen readers announce only "button" or nothing. `ModalCloseButton` is named "Close" by the library, and `Progress scrollProgress` is decorative.

An `Input`, `Textarea` or `Select` with no label: a `placeholder` is not one, so screen readers do not say what the field is for. A field inside a `Field` or `Label` (also one in another file that may wrap it), inside a `<label>`, with an `id` (a `<label htmlFor>` may point at it), with `aria-label` or `aria-labelledby`, or inside a component of yours that takes a `label`, `title` or `legend` prop is fine, and so are `type="hidden"` and the button types. A `SegmentedControl` needs an `aria-label` (or a `Field`) too, or it is announced as "radio group".

```tsx
<IconButton><Trash /></IconButton>                     // ❌
<IconButton aria-label="Delete"><Trash /></IconButton> // ✅
<Input placeholder="Search" />                         // ❌
<Input aria-label="Search" placeholder="Search" />     // ✅
```

### `button-type`

A `Button` or `IconButton` inside a `form` (or a component with `as="form"`) without `type`. The browser treats it as a submit button, so a click on Cancel submits the form. A link button (`href`) is fine.

```tsx
<form><Button onClick={cancel}>Cancel</Button></form>               // ❌
<form><Button type="button" onClick={cancel}>Cancel</Button></form> // ✅
```

### `no-clickable-card`

A `Card` with `onClick` and no `href` renders a `div`: the keyboard cannot reach it and screen readers do not announce it as a control. Use `href` to navigate, `as="button"` for an action, or put a `Button` inside.

```tsx
<Card onClick={() => go("/x")}>   // ❌
<Card href="/x">                   // ✅
```

### `no-nested-interactive`

A link or button inside another link or button: a `Button` in a `Link` (VaneUI's, or a router's `Link`, `NextLink` or `RouterLink` with `href` or `to`), an `IconButton` in a `Card href`. Browsers repair the markup in different ways, and the inner control cannot be reached. Give the outer component `href` and `as` instead. `as` decides the element: `<Button as="span">` inside a link is fine, and `<Stack tag="a">` or `tag={NextLink}` counts as a link.

```tsx
<Link href="/docs"><Button>Docs</Button></Link>   // ❌
<Button href="/docs" as={NextLink}>Docs</Button>  // ✅
```

## Settings

```js
export default [
  vaneui.configs.recommended,
  {
    settings: {
      vaneui: {
        // Packages that re-export @vaneui/ui components, checked like @vaneui/ui itself.
        importSources: ["@acme/ui"],
        // Your app's ThemeProvider defaults, for providers the rules cannot read (a theme
        // built at runtime, themeOverride): here a Button is md and filled.
        themeDefaults: { button: { main: { md: true, filled: true } } },
      },
    },
  },
];
```

`themeDefaults` takes the same object as the `ThemeProvider` prop: the flat form for `badge`, `text` or `row`, and the nested form for `button.main`, `card.header` and the other parts. The rules read the providers in your code on their own (see [`no-default-prop`](#no-default-prop)); set `themeDefaults` when a provider's value is only known at runtime, and the default checks stay on with these values.

## How the rules know the library

For each linted file, the plugin loads the `@vaneui/ui` that file resolves and reads its `defaultTheme` and `ComponentKeys`: every component's theme node, its defaults, its prop categories and, for each prop, the classes it adds. That is read once per installed copy (about 150ms). If the library cannot be loaded, the rules use a snapshot of the release the plugin was published with (`src/snapshot.json`).

To find your ThemeProviders, the plugin lists the code files of the project around the linted file (the folder of the nearest `package.json`, without `node_modules`, build output, hidden folders and nested packages) and parses the ones that mention `ThemeProvider`, `themeDefaults` or `themeOverride`, with the parser of your ESLint config, else TypeScript. Files are read again only when they change.

## Contributing

```bash
npm install
npm test           # type check, then every rule's tests, the message catalog, whole files through ESLint and Oxlint
npm run snapshot   # rewrite src/snapshot.json after updating the @vaneui/ui devDependency
```

Each rule has a test file in `tests/rules/` with code it must report and code it must leave alone. `tests/messages.test.js` lists every message word for word. `tests/fixtures/apps/clean.tsx` is idiomatic VaneUI code that must get no report, and `mistakes.tsx` marks each mistake with the rule that must report it.

A false positive or a missing rule: [open an issue](https://github.com/vaneui/eslint-plugin/issues/new/choose) with the code it was run on.

## License

[MIT](LICENSE)
