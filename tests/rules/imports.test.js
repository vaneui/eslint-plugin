// Which elements the rules check: only VaneUI components, however they are imported.

import { RuleTester } from "eslint";
import plugin from "../../src/index.js";
import { filename, tester } from "../helpers.js";

const rule = /** @type {any} */ (plugin.rules)?.["no-default-prop"];

tester.run("imports", rule, {
  valid: [
    // A component of your own, or of another package, with the same name.
    { code: 'import { Button } from "./my-button";\n<Button sm>x</Button>', filename },
    { code: 'import { Button } from "@acme/ui";\n<Button sm>x</Button>', filename },
    // Not imported at all.
    { code: "<Button sm>x</Button>", filename },
    // A type import brings no component.
    { code: 'import type { Button } from "@vaneui/ui";\n<Button sm>x</Button>', filename },
    // A name the library does not export as a component.
    { code: 'import { ThemeProvider } from "@vaneui/ui";\n<ThemeProvider sm>x</ThemeProvider>', filename },
  ],
  invalid: [
    { code: 'import { Button as B } from "@vaneui/ui";\n<B sm>x</B>', output: 'import { Button as B } from "@vaneui/ui";\n<B>x</B>', filename, errors: [{ messageId: "isDefault", data: { prop: "sm", name: "Button" } }] },
    { code: 'import * as V from "@vaneui/ui";\n<V.Button sm>x</V.Button>', output: 'import * as V from "@vaneui/ui";\n<V.Button>x</V.Button>', filename, errors: 1 },
    { code: 'import { Button } from "@vaneui/ui/button";\n<Button sm>x</Button>', output: 'import { Button } from "@vaneui/ui/button";\n<Button>x</Button>', filename, errors: 1 },
    {
      code: 'import { Button } from "@acme/ui";\n<Button sm>x</Button>',
      output: 'import { Button } from "@acme/ui";\n<Button>x</Button>',
      filename,
      settings: { vaneui: { importSources: ["@acme/ui"] } },
      errors: 1,
    },
  ],
});

// Plain JavaScript with JSX, parsed by ESLint's own parser.
new RuleTester({ languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } } }).run("plain JS", rule, {
  valid: [{ code: 'import { Button } from "@vaneui/ui";\n<Button md>x</Button>', filename: filename.replace(/\.tsx$/, ".jsx") }],
  invalid: [{ code: 'import { Button } from "@vaneui/ui";\n<Button sm>x</Button>', output: 'import { Button } from "@vaneui/ui";\n<Button>x</Button>', filename: filename.replace(/\.tsx$/, ".jsx"), errors: 1 }],
});
