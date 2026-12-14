import { Badge, Button, Row } from "@vaneui/ui";

// demo.tsx renders this page inside a provider that makes Buttons md, so sm may undo it. The
// other providers of the project never wrap it: preview.tsx wraps only its own elements, a test
// renders it on its own, and root.tsx's themeOverride returns the theme unchanged.
export function Page() {
  return (
    <Row>
      <Button sm>Small, though demo.tsx makes Buttons md</Button>
      <Badge secondary /* expect: no-default-prop */>Gray by default</Badge>
    </Row>
  );
}
