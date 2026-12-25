# Changelog

All notable changes to `@vaneui/eslint-plugin` are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the package
follows semantic versioning: a new rule, option or report on code that passed before is a minor
release, a fix that reports less is a patch. A rule moved into `recommended` or removed is a minor
while the version is below 1.0 and a major after it.

## Unreleased

## 0.3.0

`2026-12-25`

### Added

- The rules know the new prop names of `@vaneui/ui` 1.17.0: `as` (it was `tag`), `prefix` and `suffix`
  (`startSection` and `endSection`), `laptopHide`, `laptopShow`, `laptopStack` and `laptopWFull`
  (`desktop*`), `flexNowrap` (`flexNoWrap`) and `radioGroup` (`radiogroup`). They read both names as
  one prop. Fixes and messages use the new name when the installed library has it, and the old name
  with an older library. Without this, `no-clickable-card` reported `<Card as="button" onClick>`,
  and `button-type` and `no-nested-interactive` did not see the element that `as` renders.

### Changed

- The bundled snapshot, used when `@vaneui/ui` cannot be resolved from the linted file, is read
  from `@vaneui/ui` 1.17.0, so without an installed library the rules suggest the new names.

## 0.2.3

`2026-12-15`

### Added

- `prefer-prop` reports `flex-1`, `flex-auto` and `flex-none` in the `className` of a `Select` or an
  `Input` with `startSection` or `endSection`, and offers `flex1`, `flexAuto` and `flexNone`, when
  the installed `@vaneui/ui` is 1.11.0 or later: from that release the props go to the wrapper
  around the field, like `className`. It left those classes alone before, and the README already
  listed `flex-1` among the reported classes. `self-center` and the other `self-*` classes on
  these fields become `alignSelfCenter` and the other `alignSelf*` props, which `@vaneui/ui` 1.12.1
  added to `Input`, `Select` and `Textarea`.
- The bundled snapshot, used when `@vaneui/ui` cannot be resolved from the linted file, is read
  from `@vaneui/ui` 1.12.1, with `minHDvh`, `hDvh`, `textBalance`, `textPretty` and the other props
  of that release.

## 0.2.2

`2026-12-14`

### Fixed

- The package page on npmjs.com shows the README again. 0.2.1 has none, because npm recorded an
  alpha of the same commit after it. The code is the same as in 0.2.1.

## 0.2.1

`2026-12-14`

### Fixed

- `no-double-padding` no longer reports a `Stack` inside a layout box with an appearance, such as
  `<Container warning>` or `<Col secondary>`: the appearance paints a tinted surface, and the
  Stack's padding is that surface's inset (0.2.0 reported it when the box had neither `filled`
  nor a border). A `Stack` with an appearance of its own inside a padded `Card` is no longer
  reported either. With `ghost` or `transparent` the box paints nothing, and it is still reported.

## 0.2.0

`2026-12-14`

### Added

- `no-default-prop` and `prefer-prop` read the ThemeProviders of the project. Inside a provider in
  the same file, its `themeDefaults` are the defaults: `<Button md>` under a provider that makes
  Buttons `md` is reported, `<Button sm>` is not (0.1.0 reported `sm` there and missed `md`).
  Values in a `const`, an imported file, `tsconfig` paths and re-exports are read. A provider in
  another file that renders `children` can wrap any component, so the settings it changes are
  no longer reported anywhere; a provider that wraps only its own elements reaches only the
  files its file imports, and the rest of its own file when it wraps a component of that file. Providers in tests and stories are skipped. A provider the rules cannot
  read (`themeOverride`, `theme`, values built at runtime) turns the default checks off where it
  may wrap the element, unless `settings.vaneui.themeDefaults` declares the app's defaults; a
  `themeOverride` that returns the theme unchanged is ignored.
- `no-default-prop` knows the components that hand their size (or more) to the components inside
  them: `Field` and `Label` to their form controls, `RadioGroup` to `Radio`, `AvatarGroup` to
  `Avatar`, `Accordion` to `AccordionItem`, `SegmentedControl` to its segments. A prop that
  repeats what the parent hands down is reported with a message that names the parent
  (`<Label row>Agree <Checkbox sm /></Label>`); one that differs is no longer reported
  (`<Checkbox md>` in a `Label`, which 0.1.0 reported as the Checkbox default). Parents in other
  files count like providers; where they may wrap the element, a prop that repeats both what they
  hand down and the element's own default is still reported.
- `prefer-prop` reports classes the component always adds, such as `mx-auto` on a `Container`,
  `grid-cols-3` on a `Grid3` and `text-balance` on the titles, and fixes them by removing the class.
  It also knows props whose class the library writes together with others (`truncate`, `w-screen`)
  and the show props (`mobile:hidden` is `mobileShow`), and sees classes with the important mark
  (`!rounded-none`), which it reports without a fix.
- `no-theme-classes` reports corner radius classes (`rounded-lg`) on components with shape props,
  border classes (`border`, `border-t`) on components with the matching prop (once, with their
  color), the library's color of an appearance in a background or text class
  (`text-(--color-text-tertiary)` on a `Text` is `tertiary`; a text color only where the appearance
  colors nothing else), `p-0` and `gap-0` where the component has that
  spacing of its own (`noPadding`, `noGap`), and classes with the important mark (`!p-4`).
- `accessible-name` reports an `Input`, `Textarea` or `Select` with no label (a placeholder is not
  one) and a `SegmentedControl` with no name. A field in a `Field` or `Label`, in a `<label>`, with
  an `id` or `aria-label`, or inside a component of yours that takes a `label` prop is fine.

### Changed

- `no-theme-classes` asks for the `padding` prop on components without padding by default (`Row`,
  `Col`, the Grids, `Container`), instead of a size prop.

### Fixed

- `no-default-prop` no longer reports `padding` on a `Card` that holds `CardHeader`, `CardBody` or
  `CardFooter` (or a component that may render them): it keeps the Card's own inset.
- `prefer-prop` no longer reports a class paired with a variant of the same kind
  (`hidden dark:block`), nor the classes of `Select` and of `Input` with `startSection` or
  `endSection` that go to the wrapper around the field (`flex-1` there is `flex1` on the wrapper,
  and the rest of the props go to the field).
- `no-nested-interactive` follows `tag`: `<Button tag="span">` inside a link is fine, and a
  component with `tag="a"` or a router link as `tag` counts as a link around its children.
- `stacked-row-stretch` no longer reports a Row whose children are full width by default
  (`Field`, `Input`, `Select`, `Alert`, `Table`).
- `no-theme-classes` no longer reports colors on components without appearance props (`Overlay`,
  `Skeleton`), nor font sizes on layout boxes whose size sets the gap and padding but not the
  text (`Row`, `Col`, `Stack`, `Card`, `Section`, `Container`, the Grids).
- `no-double-padding` no longer reports a Stack that pads a filled or bordered component between
  it and the padded surface around it, also when that box is drawn with classes (`border`, `bg-*`,
  `shadow`, `ring`), nor a Stack that is such a box itself.
- `no-theme-classes` no longer reports colors that follow another element (`group-hover:`,
  `peer-checked:`), border colors on components that draw no border from their props (`Text`),
  and asks for `noPadding` or `noGap` instead of a size prop for `p-0` and `gap-0`.

## 0.1.0

`2026-12-14`

### Added

- The first release: twelve rules for code that uses `@vaneui/ui`, in ESLint 9 and later (flat
  config) and in Oxlint as a JS plugin.
  - Props: `prefer-prop` (a Tailwind class that a prop emits, fixed by `--fix`), `no-default-prop`
    (a prop that repeats the default, fixed), `no-conflicting-props` (two props of one category;
    `paddingX paddingY` gets a suggestion to use `padding`), `no-theme-classes` (Tailwind colors,
    font sizes, gap and padding on a VaneUI component).
  - Layout: `prefer-layout-component`, `no-double-padding`, `stacked-row-stretch`.
  - Bugs and accessibility: `field-has-control`, `accessible-name`, `button-type`,
    `no-clickable-card`, `no-nested-interactive`.
- `recommended` (style rules warn, bugs are errors) and `strict` (all errors) configs.
- The rules read the `@vaneui/ui` installed in the linted project (defaults, prop categories, the
  classes each prop emits), and fall back to a snapshot of 1.10.2 when it cannot be loaded.
- Settings: `settings.vaneui.importSources` for packages that re-export the components, and
  `settings.vaneui.themeDefaults` for the defaults your `ThemeProvider` sets.
