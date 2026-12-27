import { describe, expect, expectTypeOf, it } from "vitest";
import { z } from "zod";
import { z as z3 } from "zod3";
import {
  createDraft,
  validateDraft,
  type RecordFormField,
  type RecordFormInput,
  type RecordFormOutput,
  type RecordFormSchema,
} from "./recordFormModel";

const options = [
  { value: "electrical", label: "Electrical" },
  { value: "finishes", label: "Finishes" },
];

const fields = [
  { name: "title", label: "Title", type: "text" },
  { name: "contact", label: "Contact email", type: "email" },
  { name: "copyTo", label: "Copy to", type: "email" },
  { name: "amount", label: "Amount", type: "number" },
  { name: "crew", label: "Crew size", type: "number" },
  { name: "trade", label: "Trade", type: "select", options },
  { name: "start", label: "Start", type: "date" },
  { name: "end", label: "End", type: "date" },
  { name: "at", label: "Time", type: "time" },
  { name: "urgent", label: "Urgent", type: "switch" },
  { name: "notes", label: "Notes", type: "textarea" },
] as const satisfies readonly RecordFormField[];

// The same form in each version, written the way that version prefers.
const schema3 = z3
  .object({
    title: z3.string().min(3, "Use at least 3 characters"),
    contact: z3.string().email(),
    copyTo: z3.string().email().optional(),
    amount: z3.number().positive("Enter an amount above zero"),
    crew: z3.number().int(),
    trade: z3.enum(["electrical", "finishes"]),
    start: z3.string().date(),
    end: z3.string().date().nullable(),
    at: z3.string().time(),
    urgent: z3.boolean(),
    notes: z3.string().default("No notes"),
  })
  .refine(({ urgent, amount }) => !(urgent && amount > 5000), {
    message: "Urgent requests are limited to 5,000",
  });
const schema4 = z
  .object({
    title: z.string().min(3, "Use at least 3 characters"),
    contact: z.email(),
    copyTo: z.email().optional(),
    amount: z.number().positive("Enter an amount above zero"),
    crew: z.number().int(),
    trade: z.enum(["electrical", "finishes"]),
    start: z.iso.date(),
    end: z.iso.date().nullable(),
    at: z.iso.time(),
    urgent: z.boolean(),
    notes: z.string().default("No notes"),
  })
  .refine(({ urgent, amount }) => !(urgent && amount > 5000), {
    message: "Urgent requests are limited to 5,000",
  });

const validDraft = {
  title: "Panel upgrade",
  contact: "site@example.com",
  copyTo: "",
  amount: "1,250.50",
  crew: "4",
  trade: "electrical",
  start: "2026-03-02",
  end: "",
  at: "08:30:00",
  urgent: false,
  notes: "",
};

const versions: [string, RecordFormSchema][] = [
  ["Zod 3", schema3],
  ["Zod 4", schema4],
];

describe.each(versions)("a %s schema", (_version, schema) => {
  const check = (changes: Partial<typeof validDraft>) =>
    validateDraft(schema, fields, { ...validDraft, ...changes });

  it("returns parsed values, with blanks as undefined, null or the default", () => {
    expect(check({})).toEqual({
      success: true,
      data: {
        title: "Panel upgrade",
        contact: "site@example.com",
        amount: 1250.5,
        crew: 4,
        trade: "electrical",
        start: "2026-03-02",
        end: null,
        at: "08:30:00",
        urgent: false,
        notes: "No notes",
      },
    });
  });

  it("asks for each blank field in plain words", () => {
    expect(validateDraft(schema, fields, createDraft(fields))).toMatchObject({
      errors: {
        title: "Use at least 3 characters",
        contact: "Enter contact email",
        amount: "Enter amount",
        crew: "Enter crew size",
        trade: "Choose trade",
        start: "Choose a date",
        at: "Choose a time",
      },
    });
  });

  it("explains wrong formats, numbers and choices in plain words", () => {
    expect(
      check({
        contact: "nope",
        copyTo: "also nope",
        amount: "12abc",
        crew: "2.5",
        trade: "plumbing",
        start: "2026-13-40",
        at: "25:99",
      }),
    ).toMatchObject({
      errors: {
        contact: "Enter an email address like name@example.com",
        copyTo: "Enter an email address like name@example.com",
        amount: "Enter a number",
        crew: "Use a whole number",
        trade: "Choose trade",
        start: "Choose a real date",
        at: "Choose a real time",
      },
    });
  });

  it("reports a failed refine on the object as a form error", () => {
    expect(check({ urgent: true, amount: "9000" })).toEqual({
      success: false,
      errors: {},
      formError: "Urgent requests are limited to 5,000",
    });
  });
});

describe("a message written in the schema", () => {
  const crewFields: RecordFormField[] = [
    { name: "size", label: "Size", type: "number" },
    { name: "lead", label: "Lead", type: "email" },
    { name: "trade", label: "Trade", type: "select", options },
  ];
  const crew3 = z3.object({
    size: z3
      .number({
        required_error: "How many people?",
        invalid_type_error: "Digits only",
      })
      .int("Whole people only"),
    lead: z3.string().email("Ask the lead for an email"),
    trade: z3.enum(["electrical"], {
      errorMap: () => ({ message: "Pick what they do" }),
    }),
  });

  it("wins over the plain wording in Zod 3 too", () => {
    expect(
      validateDraft(crew3, crewFields, { size: "", lead: "", trade: "" }),
    ).toMatchObject({
      errors: {
        size: "How many people?",
        lead: "Ask the lead for an email",
        trade: "Pick what they do",
      },
    });
    const sizeError = (size: string) => {
      const result = validateDraft(crew3, crewFields, {
        size,
        lead: "a@example.com",
        trade: "electrical",
      });
      return result.success ? null : result.errors.size;
    };
    expect(sizeError("many")).toBe("Digits only");
    expect(sizeError("2.5")).toBe("Whole people only");
  });
});

describe("types", () => {
  it("match z.input and z.output in both versions", () => {
    expectTypeOf<RecordFormInput<typeof schema3>>().toEqualTypeOf<
      z3.input<typeof schema3>
    >();
    expectTypeOf<RecordFormOutput<typeof schema3>>().toEqualTypeOf<
      z3.output<typeof schema3>
    >();
    expectTypeOf<RecordFormInput<typeof schema4>>().toEqualTypeOf<
      z.input<typeof schema4>
    >();
    expectTypeOf<RecordFormOutput<typeof schema4>>().toEqualTypeOf<
      z.output<typeof schema4>
    >();
  });
});
