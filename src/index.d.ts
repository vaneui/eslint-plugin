import type { ESLint, Linter } from "eslint";

declare const plugin: ESLint.Plugin & {
  configs: {
    /** Every rule: errors for bugs (conflicting props, missing names, buttons that submit), warnings for the rest. */
    recommended: Linter.Config;
    /** Every rule as an error. */
    strict: Linter.Config;
  };
};

export default plugin;
