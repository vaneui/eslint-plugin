// prefer-prop: a Tailwind class in className that a VaneUI prop emits on that component.

import { run } from "../helpers.js";

run("prefer-prop", "Card, Col, Row, Img, Code, Badge, Text, Button, Stack, Input, Select", {
  valid: [
    // Classes no prop emits.
    '<Card className="w-64">x</Card>',
    '<Col className="max-w-prose">x</Col>',
    '<Row className="gap-x-2 px-4">x</Row>',
    '<Text className="tracking-[0.2em]">x</Text>',
    // Not a VaneUI element: a plain element, a local component, a component of another package.
    '<div className="min-w-0 flex-1 items-center" />',
    'function Box(p) { return null } <Box className="min-w-0" />',
    // State and dark-mode variants have no prop.
    '<Row className="hover:flex-1 dark:hidden md:items-start">x</Row>',
    // A class that maps to a prop of a category this component does not have.
    '<Img src="a.png" alt="" className="tracking-wide" />',
    // No className, an empty one, or one with no value.
    "<Row>x</Row>",
    '<Row className="">x</Row>',
    "<Row className>x</Row>",
    // The prop's class written with a different value: w-64 is not wFull.
    '<Button className="w-64">x</Button>',
    // A class paired with a variant of the same setting stays with it: the prop would read like
    // the HTML hidden attribute next to "dark:block".
    '<Img src="a.png" alt="" className="hidden dark:block" />',
    '<Row className="flex md:hidden">x</Row>',
    // A Select, or an Input with a section, puts className on a wrapper around the field, and
    // flex1 would go to the field inside: not the same.
    '<Input startSection={<Search />} className="flex-1" />',
    '<Input endSection="kg" className="min-w-0" />',
    '<Select className="flex-1"><option>a</option></Select>',
    '<Input {...field} className="flex-1" />',
    // The field's default width is the field's, not the wrapper's.
    '<Select className="w-full"><option>a</option></Select>',
  ],
  invalid: [
    {
      code: '<Card className="min-w-0 flex-1">x</Card>',
      output: "<Card minW0 flex1>x</Card>",
      errors: [
        { messageId: "useProp", data: { cls: "min-w-0", prop: "minW0", name: "Card" } },
        { messageId: "useProp", data: { cls: "flex-1", prop: "flex1", name: "Card" } },
      ],
    },
    // Other classes stay in className, after the new props.
    { code: '<Col flex1 className="min-w-0 w-64">x</Col>', output: '<Col flex1 minW0 className="w-64">x</Col>', errors: [{ messageId: "useProp" }] },
    // A variant of another setting does not hold the class back.
    { code: '<Img src="a.png" alt="" className="hidden dark:opacity-80" />', output: '<Img src="a.png" alt="" hidden className="dark:opacity-80" />', errors: [{ messageId: "useProp" }] },
    // Without a section, an Input's className and props both go to the field.
    { code: '<Input className="flex-1" />', output: "<Input flex1 />", errors: [{ messageId: "useProp", data: { cls: "flex-1", prop: "flex1", name: "Input" } }] },
    // Props the wrapper takes (width, shrink, hide and show) still convert on a wrapped field.
    { code: '<Select className="shrink-0"><option>a</option></Select>', output: "<Select noShrink><option>a</option></Select>", errors: [{ messageId: "useProp" }] },
    { code: '<Input startSection="https://" className="w-fit" />', output: '<Input startSection="https://" wFit />', errors: [{ messageId: "useProp" }] },
    { code: '<Text className="text-center italic">x</Text>', output: "<Text textCenter italic>x</Text>", errors: 2 },
    { code: '<Button className="rounded-full">x</Button>', output: "<Button pill>x</Button>", errors: [{ messageId: "useProp", data: { cls: "rounded-full", prop: "pill", name: "Button" } }] },
    // The library breakpoints count: max-mobile:, max-tablet:, max-desktop:.
    { code: '<Col className="max-tablet:w-full">x</Col>', output: "<Col tabletWFull>x</Col>", errors: [{ messageId: "useProp", data: { cls: "max-tablet:w-full", prop: "tabletWFull", name: "Col" } }] },
    { code: '<Stack className="max-mobile:hidden">x</Stack>', output: "<Stack mobileHide>x</Stack>", errors: 1 },
    // The class repeats a default: removed, and no prop is added.
    { code: '<Code className="w-fit">x</Code>', output: "<Code>x</Code>", errors: [{ messageId: "isDefault", data: { cls: "w-fit", prop: "wFit", name: "Code" } }] },
    { code: '<Row className="items-center gap-x-2">x</Row>', output: '<Row className="gap-x-2">x</Row>', errors: [{ messageId: "isDefault" }] },
    { code: '<Button className="cursor-pointer">x</Button>', output: "<Button>x</Button>", errors: [{ messageId: "isDefault" }] },
    // The prop is already set: the class goes.
    { code: '<Text breakWords className="break-words">x</Text>', output: "<Text breakWords>x</Text>", errors: [{ messageId: "alreadySet", data: { cls: "break-words", prop: "breakWords", name: "Text" } }] },
    // A class written twice is reported once.
    { code: '<Row className="flex-1 flex-1">x</Row>', output: "<Row flex1>x</Row>", errors: 1 },
    // Single quotes are kept.
    { code: "<Col className='min-w-0 w-64'>x</Col>", output: "<Col minW0 className='w-64'>x</Col>", errors: 1 },
    // A string in braces is still a static className.
    { code: '<Badge className={"justify-center"}>x</Badge>', output: "<Badge justifyCenter>x</Badge>", errors: 1 },
    // Reported without a fix: another prop of the category is set, so the class may override it on purpose.
    { code: '<Row itemsStart className="items-center">x</Row>', output: null, errors: [{ messageId: "useProp" }] },
    // Reported without a fix: className is not one static string.
    { code: '<Col className={cn("min-w-0", open && "w-64")}>x</Col>', output: null, errors: [{ messageId: "useProp" }] },
    { code: "<Col className={`min-w-0 ${extra}`}>x</Col>", output: null, errors: [{ messageId: "useProp" }] },
    // Reported without a fix: a class that holds a double quote cannot be moved into a quoted attribute.
    { code: `<Col className={'min-w-0 content-["x"]'}>x</Col>`, output: null, errors: 1 },
  ],
});
