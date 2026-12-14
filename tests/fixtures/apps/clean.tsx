// Idiomatic VaneUI code, written the way the docs show it. No rule may report anything here.
import { useState } from "react";
import NextLink from "next/link";
import {
  Accordion, AccordionItem, Alert, Avatar, AvatarGroup, Badge, Breadcrumb, BreadcrumbItem, Button, Card, CardBody,
  CardFooter, CardHeader, Checkbox, Chip, Code, Col, Container, Divider, Field, Grid3, IconButton, Img, Input, Kbd,
  Label, Link, List, ListItem, Mark, Menu, MenuItem, Modal, ModalBody, ModalCloseButton, ModalFooter, ModalHeader,
  NavLink, PageTitle, Progress, Row, Section, SectionTitle, SegmentedControl, SegmentedControlItem, Select, Skeleton,
  Spinner, Stack, Table, Tbody, Td, Text, Th, Thead, Title, Tr,
} from "@vaneui/ui";

declare const user: { name: string; photo: string; bio?: string } | undefined;
declare const editors: { id: string; name: string; photo: string }[];
declare const errors: { email?: string };
declare function save(e: unknown): void;
declare function cancel(): void;
declare const Trash: () => null;
declare const Home: () => null;
declare const Settings: () => null;
declare const ChevronDown: () => null;
declare const Search: () => null;

export function Dashboard() {
  return (
    <Container>
      <Section>
        <PageTitle>Dashboard</PageTitle>
        <Text>Welcome back.</Text>
      </Section>
      <Section>
        <SectionTitle>Overview</SectionTitle>
        <Row mobileStack itemsStretch>
          <Card>
            <Title>Revenue</Title>
            <Text tabularNums>$12,000</Text>
          </Card>
          <Card>
            <Title>Users</Title>
            <Text tabularNums>1,234</Text>
          </Card>
        </Row>
        <Grid3>
          <Card href="/features/one">
            <Title>Feature 1</Title>
            <Text>Description of feature one.</Text>
          </Card>
          <Card>
            <Img src="/a.png" alt="" aspectVideo />
            <CardBody>
              <Title>Feature 2</Title>
            </CardBody>
          </Card>
          <Card skeleton>
            <Title>Feature 3</Title>
          </Card>
        </Grid3>
      </Section>
    </Container>
  );
}

export function SignUp() {
  return (
    <Card>
      <Col>
        <Title>Sign Up</Title>
        <Label>
          Email
          <Input type="email" placeholder="you@example.com" />
        </Label>
        <Label row>
          <Checkbox />
          I agree to the terms
        </Label>
        <Field label="Email" description="We never share it." error={errors.email}>
          <Input type="email" />
        </Field>
        <Field type="url" label="Homepage" startSection="https://" />
        <Input aria-label="Search" startSection={<Search />} placeholder="Search docs" />
        <Button filled>Create Account</Button>
      </Col>
    </Card>
  );
}

export function EditForm() {
  return (
    <form onSubmit={save}>
      <Field label="Name"><Input name="name" /></Field>
      <Row>
        <Button type="button" secondary onClick={cancel}>Cancel</Button>
        <Button type="submit" filled>Save</Button>
      </Row>
    </form>
  );
}

export function Settings_() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("open");
  return (
    <Stack>
      <Row>
        <Badge success filled>Active</Badge>
        <Badge danger dot aria-label="Offline" />
        <Chip>Design</Chip>
        <Kbd>K</Kbd>
      </Row>
      <Alert warning itemsCenter>
        <Col noGap>
          <Text fontSemibold>Your trial ends in three days</Text>
          <Text>Add a payment method to keep your projects running.</Text>
        </Col>
        <Button warning filled>Add card</Button>
      </Alert>
      <SegmentedControl aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
        <SegmentedControlItem value="open">Open</SegmentedControlItem>
        <SegmentedControlItem value="closed">Closed</SegmentedControlItem>
      </SegmentedControl>
      <Accordion>
        <AccordionItem title="What does it cost?" defaultOpen>
          <Text>Nothing: the library is open source.</Text>
        </AccordionItem>
      </Accordion>
      <Breadcrumb>
        <BreadcrumbItem href="/" tag={NextLink}>Home</BreadcrumbItem>
        <BreadcrumbItem>Button</BreadcrumbItem>
      </Breadcrumb>
      <AvatarGroup aria-label="Editors" max={3}>
        {editors.map((e) => <Avatar key={e.id} src={e.photo} name={e.name} />)}
      </AvatarGroup>
      <Row>
        <Avatar name="Maya Okafor" />
        <Col noGap minW0>
          <Text truncate>Maya Okafor</Text>
          <Text sm secondary truncate>maya.okafor@example.com</Text>
        </Col>
      </Row>
      <Col divided>
        <Row sm paddingY justifyBetween>
          <Text>Plan</Text>
          <Text secondary>Pro</Text>
        </Row>
      </Col>
      <Table alignMiddle tabularNums>
        <Thead><Tr><Th>Customer</Th><Th textRight>Amount</Th></Tr></Thead>
        <Tbody>
          <Tr><Td>Halcyon Labs</Td><Td textRight>$12,480.00</Td></Tr>
        </Tbody>
      </Table>
      <List listDecimal>
        <ListItem>Step one</ListItem>
      </List>
      <Text>Run <Code>npm install @vaneui/ui</Code> to read the <Mark>part that matters</Mark>.</Text>
      <Link href="https://github.com" external>GitHub</Link>
      <Spinner aria-label="Loading" />
      <Progress value={40} aria-label="Upload" />
      <Progress scrollProgress xs sharp />
      <Skeleton aspectVideo />
      <Select autosize aria-label="Rows per page"><option>10</option></Select>
      <IconButton aria-label="Delete"><Trash /></IconButton>
      <Divider />
      <Menu trigger={<Button>Actions <ChevronDown /></Button>}>
        <MenuItem>Edit</MenuItem>
        <MenuItem danger>Delete</MenuItem>
      </Menu>
      <Button onClick={() => setOpen(true)}>Open Dialog</Button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <ModalHeader>
          <Title>Confirm Action</Title>
          <ModalCloseButton />
        </ModalHeader>
        <ModalBody>
          <Text>Are you sure you want to proceed?</Text>
        </ModalBody>
        <ModalFooter>
          <Button secondary onClick={() => setOpen(false)}>Cancel</Button>
          <Button filled onClick={() => setOpen(false)}>Confirm</Button>
        </ModalFooter>
      </Modal>
      <Card>
        <CardHeader>
          <Title>Settings</Title>
          <Badge success>Active</Badge>
        </CardHeader>
        <CardBody>
          <Text>Configure your preferences below.</Text>
        </CardBody>
        <CardFooter>
          <Button secondary>Cancel</Button>
          <Button filled>Save</Button>
        </CardFooter>
      </Card>
    </Stack>
  );
}

export function Sidebar({ path }: { path: string }) {
  return (
    <Col tag="nav" aria-label="Settings" noGap glide>
      <NavLink href="/dashboard" tag={NextLink} active={path === "/dashboard"}><Home /> Dashboard</NavLink>
      <NavLink href="/settings" tag={NextLink} indicatorStart><Settings /> Settings</NavLink>
      <Row tabletStack>
        <Button href="/docs" tag={NextLink} mobileWFull>Documentation</Button>
      </Row>
    </Col>
  );
}

// Plain elements with classes that no layout component replaces.
export function Wrapper() {
  return (
    <div className="relative min-h-screen">
      <div className="grid grid-cols-[16rem_1fr]">
        <span className="inline-flex">x</span>
      </div>
    </div>
  );
}
