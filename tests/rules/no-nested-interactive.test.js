// no-nested-interactive: a link or button inside another link or button.

import { run } from "../helpers.js";

run("no-nested-interactive", "Button, Card, Link, IconButton, NavLink, Text, Row, Badge, Menu, MenuItem, Label, Checkbox, Stack", {
  valid: [
    '<Card href="/x"><Text>x</Text></Card>',
    '<Button href="/docs" tag={NextLink}>Docs</Button>',
    "<Card><Button>x</Button></Card>",
    '<Row><Button>a</Button><Link href="/b">b</Link></Row>',
    // A trigger passed as a prop is not inside the menu's items.
    "<Menu trigger={<Button>Actions</Button>}><MenuItem>Edit</MenuItem></Menu>",
    // A Badge without href is not interactive.
    "<Button>Inbox <Badge>3</Badge></Button>",
    // A component named like a link but without a destination.
    "<FooterLink><Button>x</Button></FooterLink>",
    // A label around its control is the normal pattern.
    "<Label row><Checkbox /> Remember me</Label>",
    // A Button rendered as another element is a label that looks like a button, the usual way
    // to show a call to action inside a link card.
    '<Stack href="/pricing"><Text>Pro plan</Text><Button tag="span" filled>Choose</Button></Stack>',
    '<Card href="/x"><Button tag="div">Open</Button></Card>',
    // An outer Button rendered as a plain element is not a host.
    '<Button tag="div"><Link href="/x">x</Link></Button>',
    // A tag computed at runtime: the rule cannot tell.
    '<Card href="/x"><Button tag={as}>Open</Button></Card>',
  ],
  invalid: [
    { code: '<Link href="/docs"><Button>Docs</Button></Link>', errors: [{ messageId: "nested", data: { name: "Button", host: "Link", as: "tag" } }] },
    { code: '<Card href="/x"><IconButton aria-label="More" /></Card>', errors: [{ messageId: "nested", data: { name: "IconButton", host: "Card", as: "tag" } }] },
    { code: '<Button><Link href="/x">x</Link></Button>', errors: [{ messageId: "nested", data: { name: "Link", host: "Button", as: "tag" } }] },
    { code: '<NavLink href="/x"><Button>y</Button></NavLink>', errors: 1 },
    // Router links: Next.js, React Router and others.
    { code: '<NextLink href="/docs"><Button>Docs</Button></NextLink>', errors: [{ messageId: "nested", data: { name: "Button", host: "NextLink", as: "tag" } }] },
    { code: '<RouterLink to="/docs"><IconButton aria-label="Docs" /></RouterLink>', errors: 1 },
    // Plain HTML hosts.
    { code: '<a href="/x"><Button>x</Button></a>', errors: [{ messageId: "nested", data: { name: "Button", host: "a", as: "tag" } }] },
    { code: "<button><Checkbox /></button>", errors: [{ messageId: "nested", data: { name: "Checkbox", host: "button", as: "tag" } }] },
    // A VaneUI component rendered as a link or button.
    { code: '<Card tag="button" onClick={open}><Button>x</Button></Card>', errors: 1 },
    // A tag that renders a link or a router link is still interactive.
    { code: '<Stack href="/x"><Button tag="a" href="/y">y</Button></Stack>', errors: [{ messageId: "nested", data: { name: "Button", host: "Stack", as: "tag" } }] },
    { code: '<Card href="/x"><Button tag={NextLink} href="/y">y</Button></Card>', errors: 1 },
    // A Badge with href is a link.
    { code: '<Button><Badge href="/inbox">3</Badge></Button>', errors: 1 },
    // Deeper, through layout and .map().
    { code: '<Card href="/x"><Row>{tags.map((t) => <Button key={t}>{t}</Button>)}</Row></Card>', errors: 1 },
  ],
});
