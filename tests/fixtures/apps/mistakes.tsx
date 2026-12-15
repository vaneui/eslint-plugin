// One mistake per element, each marked with the rule that must report it. The test reads the
// "expect:" comments and compares them with what ESLint (and Oxlint) report.
import NextLink from "next/link";
import { Button, Card, Col, Container, Field, IconButton, Input, Progress, Row, Spinner, Stack, Text, Title } from "@vaneui/ui";

declare const Trash: () => null;
declare function open(): void;

export function Mistakes() {
  return (
    <Stack>
      <Card /* expect: prefer-prop */ className="min-w-0">
        <Text /* expect: no-theme-classes */ className="text-lg">Revenue</Text>
      </Card>
      <Row /* expect: no-conflicting-props */ paddingX paddingY>
        <Button /* expect: no-default-prop */ sm>Export</Button>
      </Row>
      <Text /* expect: no-conflicting-props */ xs lg>Small or large?</Text>
      <div /* expect: prefer-layout-component */ className="flex items-center gap-2">
        <Text>Plain flex row</Text>
      </div>
      <Card>
        <Stack /* expect: no-double-padding */>Indented twice</Stack>
      </Card>
      <Row /* expect: stacked-row-stretch */ mobileStack>
        <Card>A</Card>
        <Card>B</Card>
      </Row>
      <Field /* expect: field-has-control */ label="Email" />
      <IconButton /* expect: accessible-name */>
        <Trash />
      </IconButton>
      <Spinner /* expect: accessible-name */ />
      <Progress /* expect: accessible-name */ value={40} />
      <form>
        <Input aria-label="Name" />
        <Button /* expect: button-type */>Cancel</Button>
        <Button type="submit">Save</Button>
      </form>
      <Card /* expect: no-clickable-card */ onClick={open}>
        <Title>Open me</Title>
      </Card>
      <NextLink href="/docs">
        <Button /* expect: no-nested-interactive */>Docs</Button>
      </NextLink>
      <Col /* expect: prefer-prop, no-default-prop */ gap className="flex-1">Two at once</Col>
      <Container /* expect: prefer-prop */ className="mx-auto">Centered already</Container>
      <Text /* expect: prefer-prop */ className="truncate">Cut off at the end</Text>
      <Button /* expect: no-theme-classes */ className="rounded-md">Corners by hand</Button>
      <Col /* expect: no-theme-classes */ className="border-t">Line by hand</Col>
      <Field lg label="Name">
        <Input /* expect: no-default-prop */ lg />
      </Field>
      <Row>
        <Input /* expect: accessible-name */ placeholder="Search" />
        <Button>Go</Button>
      </Row>
      <Row>
        <Input /* expect: prefer-prop */ aria-label="Weight" endSection="kg" className="flex-1" />
        <Button>Save</Button>
      </Row>
    </Stack>
  );
}
