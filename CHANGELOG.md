# Changelog

All notable changes to `@vaneui/eslint-plugin` are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the package
follows semantic versioning: a new rule, option or report on code that passed before is a minor
release, a fix that reports less is a patch. A rule moved into `recommended` or removed is a minor
while the version is below 1.0 and a major after it.

## Unreleased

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
