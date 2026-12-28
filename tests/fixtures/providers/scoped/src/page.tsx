import { Badge, Button, Row } from "@vaneui/ui";

// Only demo.tsx wraps this page, in a provider that makes Buttons md, so sm may undo it.
export function Page() {
  return (
    <Row>
      <Button sm>Small, though demo.tsx makes Buttons md</Button>
      <Badge secondary /* expect: no-default-prop */>Gray by default</Badge>
    </Row>
  );
}
