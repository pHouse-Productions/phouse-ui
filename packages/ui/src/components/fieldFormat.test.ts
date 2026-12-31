import { describe, expect, it } from "vitest";
import { z } from "zod";
import { z as z3 } from "zod3";
import { isMarkdownField } from "./fieldFormat";
import { coerceDraft } from "./recordFormModel";

const markdown = z.string().meta({ markdown: true });
const inObject = (field: z.ZodType) => z.object({ field });

describe("isMarkdownField", () => {
  it.each<[string, z.ZodType]>([
    ["nothing else", markdown],
    ["checks", markdown.trim().max(9).describe("Why")],
    ["refine", markdown.refine((text) => text !== "x")],
    ["default", markdown.default("")],
    ["prefault", markdown.prefault("")],
    ["optional", markdown.optional()],
    ["nullable", markdown.nullable()],
    ["nullish", markdown.nullish()],
    ["readonly", markdown.readonly()],
    ["catch", markdown.catch("")],
    ["transform", markdown.transform((text) => text.length)],
    ["pipe", markdown.pipe(z.string())],
    ["a pipe into it", z.string().pipe(markdown)],
    ["preprocess", z.preprocess((value) => value, markdown)],
    ["lazy", z.lazy(() => markdown)],
    [
      "many layers",
      markdown
        .trim()
        .transform((text) => text)
        .default("")
        .nullable()
        .optional()
        .readonly(),
    ],
    ["a note on a wrapper", z.string().optional().meta({ markdown: true })],
  ])("finds the note through %s", (_name, field) => {
    expect(isMarkdownField(inObject(field), "field")).toBe(true);
  });

  it("finds the field in an object that was changed or wrapped", () => {
    const base = z.object({ id: z.string(), field: markdown });
    const changed = base
      .omit({ id: true })
      .extend({ field: base.shape.field.default(""), other: z.string() })
      .refine(() => true);
    for (const schema of [
      changed,
      base.partial(),
      base.nullable(),
      base.transform((value) => value),
      z.preprocess((value) => value, base),
    ]) {
      expect(isMarkdownField(schema, "field")).toBe(true);
      expect(isMarkdownField(schema, "other")).toBe(false);
    }
  });

  it("lets an outer note turn it off", () => {
    const off = markdown.optional().meta({ markdown: false });
    expect(isMarkdownField(inObject(off), "field")).toBe(false);
  });

  it("goes by the end a pipe leads to when both have a note", () => {
    const plain = z.string().meta({ markdown: false });
    const isMarkdown = (field: z.ZodType) =>
      isMarkdownField(inObject(field), "field");
    expect(isMarkdown(markdown.pipe(plain))).toBe(false);
    expect(isMarkdown(plain.pipe(markdown))).toBe(true);
    expect(isMarkdown(markdown.pipe(plain).optional())).toBe(false);
    const objects = (from: z.ZodType, to: z.ZodType) =>
      isMarkdownField(
        z.preprocess((value) => value, inObject(from)).pipe(inObject(to)),
        "field",
      );
    expect(objects(markdown, plain)).toBe(false);
    expect(objects(plain, markdown)).toBe(true);
    // An end without a note does not hide the other one.
    expect(objects(markdown, z.string())).toBe(true);
    expect(objects(z.string(), markdown)).toBe(true);
  });

  it("stops at a schema that leads back to itself", () => {
    const self: z.ZodType = z.lazy(() => self);
    const first: z.ZodType = z.lazy(() => second.optional());
    const second: z.ZodType = z.lazy(() => first.optional());
    const piped: z.ZodType = z.lazy(() => piped.pipe(markdown));
    expect(isMarkdownField(self, "field")).toBe(false);
    expect(isMarkdownField(inObject(self), "field")).toBe(false);
    expect(isMarkdownField(inObject(first), "field")).toBe(false);
    expect(isMarkdownField(inObject(piped), "field")).toBe(true);
    for (const field of [self, self.optional(), first])
      expect(
        coerceDraft(
          z.object({ field }),
          [
            {
              name: "field",
              label: "Rows",
              kind: "rows",
              fields: [{ name: "a", label: "A" }],
            },
          ],
          { field: [{ a: " x " }] },
        ),
      ).toEqual({ field: [{ a: "x" }] });
  });

  it("ignores parts that only look like a schema's", () => {
    for (const odd of [
      { unwrap: true },
      { innerType: {}, removeDefault: "no" },
      { shape: { field: { meta: true, unwrap: 1 } } },
    ])
      expect(isMarkdownField(odd, "field")).toBe(false);
  });

  it.each<[string, z.ZodType]>([
    ["no note", z.string().default("")],
    ["another note", z.string().meta({ label: "Notes" })],
    ["a note that is not true", z.string().meta({ markdown: "yes" })],
    ["a list of Markdown", z.array(markdown).optional()],
    ["an object with Markdown inside", z.object({ field: markdown })],
  ])("is false for %s", (_name, field) => {
    expect(isMarkdownField(inObject(field), "field")).toBe(false);
  });

  it("is false without the field or without a schema", () => {
    const schema = inObject(markdown);
    for (const name of ["missing", "constructor", "toString", ""])
      expect(isMarkdownField(schema, name)).toBe(false);
    for (const nothing of [undefined, null, "text", {}, z.string(), markdown])
      expect(isMarkdownField(nothing, "field")).toBe(false);
  });

  it("is false in Zod 3, which has no notes", () => {
    const text = z3.string();
    const schema = z3
      .object({
        plain: text,
        wrapped: text.nullable().default("").optional(),
        changed: text.transform((value) => value).pipe(text),
        list: z3.array(text),
      })
      .refine(() => true);
    for (const name of ["plain", "wrapped", "changed", "list", "missing"])
      expect(isMarkdownField(schema, name)).toBe(false);
  });
});
