// stacked-row-stretch: a Row that stacks on small screens keeps itemsCenter and shrinks its cards.

import { run } from "../helpers.js";

run("stacked-row-stretch", "Row, Card, Col, Button, Badge, Input, Stack, Field, Select, Alert", {
  valid: [
    "<Row mobileStack itemsStretch><Card>a</Card><Card>b</Card></Row>",
    // Another alignment chosen on purpose.
    "<Row mobileStack itemsStart><Card>a</Card></Row>",
    '<Row mobileStack className="items-stretch"><Card>a</Card></Row>',
    // Children that keep their own width anyway.
    "<Row mobileStack><Button>a</Button><Badge>b</Badge></Row>",
    // Children that fill the width where the row stacks.
    "<Row tabletStack><Col tabletWFull>a</Col><Col tabletWFull>b</Col></Row>",
    "<Row mobileStack><Col tabletWFull>a</Col></Row>",
    "<Row tabletStack><Col desktopWFull>a</Col></Row>",
    "<Row mobileStack><Card wFull>a</Card></Row>",
    '<Row mobileStack><Card className="w-full">a</Card></Row>',
    // Children that are full width by default fill the column anyway.
    '<Row mobileStack><Field label="First name"><Input /></Field><Field label="Last name"><Input /></Field></Row>',
    "<Row tabletStack><Input /><Select><option>a</option></Select><Button>Go</Button></Row>",
    "<Row mobileStack><Alert>Saved</Alert></Row>",
    // Only a Row stacks: the prop does nothing on a column.
    "<Col mobileStack><Card>a</Card></Col>",
    // A Row that never stacks.
    "<Row><Card>a</Card><Card>b</Card></Row>",
  ],
  invalid: [
    { code: "<Row mobileStack><Card>a</Card><Card>b</Card></Row>", errors: [{ messageId: "shrinks", data: { stack: "mobileStack", child: "Card", wfull: "mobileWFull" } }] },
    { code: "<Row tabletStack><Stack>a</Stack><Button>Go</Button></Row>", errors: [{ messageId: "shrinks", data: { stack: "tabletStack", child: "Stack", wfull: "tabletWFull" } }] },
    // A full-width child does not help a Card next to it.
    { code: "<Row mobileStack><Input /><Card>b</Card></Row>", errors: [{ messageId: "shrinks", data: { stack: "mobileStack", child: "Card", wfull: "mobileWFull" } }] },
    // mobileWFull covers phones only, not the tablet range where this row already stacks.
    { code: "<Row tabletStack><Col mobileWFull>a</Col></Row>", errors: [{ messageId: "shrinks" }] },
    // One child that fills does not help the others.
    { code: "<Row mobileStack><Card wFull>a</Card><Card>b</Card></Row>", errors: 1 },
    // Children rendered by .map().
    { code: "<Row desktopStack>{plans.map((p) => <Card key={p}>x</Card>)}</Row>", errors: [{ messageId: "shrinks", data: { stack: "desktopStack", child: "Card", wfull: "desktopWFull" } }] },
  ],
});
