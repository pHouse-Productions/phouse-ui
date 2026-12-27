import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  coerceDraft,
  createDraft,
  parseNumber,
  validateDraft,
  type RecordFormDraft,
  type RecordFormField,
} from "./recordFormModel";

const schema = z
  .object({
    title: z.string().min(3, "Use at least 3 characters"),
    contact: z.email(),
    copyTo: z.email().optional(),
    amount: z.number().positive("Enter an amount above zero"),
    trade: z.enum(["electrical", "finishes"]),
    urgent: z.boolean(),
    notes: z.string().default("No notes"),
  })
  .refine((value) => !(value.urgent && value.amount > 5000), {
    message: "Urgent requests are limited to 5,000",
  });

const fields: RecordFormField<keyof z.input<typeof schema>>[] = [
  { name: "title", label: "Title", type: "text" },
  { name: "contact", label: "Contact email", type: "email" },
  { name: "copyTo", label: "Copy to", type: "email" },
  { name: "amount", label: "Amount", type: "number" },
  {
    name: "trade",
    label: "Trade",
    type: "select",
    options: [
      { value: "electrical", label: "Electrical" },
      { value: "finishes", label: "Finishes" },
    ],
  },
  { name: "urgent", label: "Urgent", type: "switch" },
  { name: "notes", label: "Notes", type: "textarea" },
];

const validDraft = {
  title: "  Panel upgrade ",
  contact: "site@example.com",
  copyTo: "",
  amount: "1,250.50",
  trade: "electrical",
  urgent: false,
  notes: "",
};

const errorsFor = (draft: RecordFormDraft) => {
  const result = validateDraft(schema, fields, draft);
  return result.success ? null : result;
};

describe("createDraft", () => {
  it("starts blank, with switches off", () => {
    expect(createDraft(fields)).toEqual({
      title: "",
      contact: "",
      copyTo: "",
      amount: "",
      trade: "",
      urgent: false,
      notes: "",
    });
  });

  it("uses initial values and keeps numbers as editable text", () => {
    expect(
      createDraft(fields, { title: "Door", amount: 0, urgent: true }),
    ).toMatchObject({ title: "Door", amount: "0", urgent: true });
  });
});

describe("parseNumber", () => {
  it("handles separators, blanks and invalid text", () => {
    expect(parseNumber(" 1,250.50 ")).toBe(1250.5);
    expect(parseNumber("-3")).toBe(-3);
    expect(parseNumber("  ")).toBeUndefined();
    expect(parseNumber("12abc")).toBeNaN();
  });
});

describe("coerceDraft", () => {
  it("drops blank optional values and keeps blank required text", () => {
    const input = coerceDraft(schema, fields, { ...validDraft, title: "" });
    expect(input).toMatchObject({ title: "", amount: 1250.5 });
    expect(input.copyTo).toBeUndefined();
    expect(input.notes).toBeUndefined();
  });
});

describe("validateDraft", () => {
  it("returns typed output with trimming, coercion and defaults", () => {
    const result = validateDraft(schema, fields, validDraft);
    expect(result).toEqual({
      success: true,
      data: {
        title: "Panel upgrade",
        contact: "site@example.com",
        amount: 1250.5,
        trade: "electrical",
        urgent: false,
        notes: "No notes",
      },
    });
    expect(result.success && result.data.copyTo).toBeUndefined();
  });

  it("maps one clear error to each empty required field", () => {
    expect(errorsFor(createDraft(fields))?.errors).toEqual({
      title: "Use at least 3 characters",
      contact: "Enter contact email",
      amount: "Enter amount",
      trade: "Choose trade",
    });
  });

  it("treats spaces in a required number field as blank", () => {
    expect(errorsFor({ ...validDraft, amount: "   " })?.errors).toEqual({
      amount: "Enter amount",
    });
  });

  it("explains invalid emails, numbers and choices", () => {
    expect(
      errorsFor({
        ...validDraft,
        contact: "nope",
        copyTo: "also nope",
        amount: "12abc",
        trade: "plumbing",
      })?.errors,
    ).toMatchObject({
      contact: "Enter an email address like name@example.com",
      copyTo: "Enter an email address like name@example.com",
      amount: "Enter a number",
    });
    expect(errorsFor({ ...validDraft, amount: "-5" })?.errors).toEqual({
      amount: "Enter an amount above zero",
    });
  });

  it("prefers a message written in the schema", () => {
    const crew = z.object({
      size: z.number("How many people?").int("Whole people only"),
      lead: z.email("Ask the lead for an email"),
    });
    const crewFields: RecordFormField[] = [
      { name: "size", label: "Size", type: "number" },
      { name: "lead", label: "Lead", type: "email" },
    ];
    expect(validateDraft(crew, crewFields, { size: "2.5", lead: "" })).toEqual({
      success: false,
      errors: { size: "Whole people only", lead: "Ask the lead for an email" },
      formError: null,
    });
    expect(
      validateDraft(crew, crewFields, { size: "", lead: "a@example.com" }),
    ).toMatchObject({ errors: { size: "How many people?" } });
  });

  it("reports problems that belong to no field as a form error", () => {
    const result = errorsFor({ ...validDraft, urgent: true, amount: "9000" });
    expect(result?.errors).toEqual({});
    expect(result?.formError).toBe("Urgent requests are limited to 5,000");
  });
});
