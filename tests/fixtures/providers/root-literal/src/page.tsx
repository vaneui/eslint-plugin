import { Badge, Button, Row } from "@vaneui/ui";

// Rendered inside the Layout of layout.tsx at runtime: sm and secondary undo its defaults.
export function Page() {
  return (
    <Row>
      <Button sm>Small, though the layout makes Buttons md</Button>
      <Badge secondary>Gray, though the layout makes Badges green</Badge>
      <Button primary /* expect: no-default-prop */>No provider changes the color</Button>
    </Row>
  );
}
