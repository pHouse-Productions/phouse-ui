// @vitest-environment happy-dom
import { act, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { z as z3 } from "zod3";
import {
  Button,
  RecordForm,
  UIProvider,
  useRecordForm,
  type RecordFormField,
  type RecordFormSection,
} from "../index";
import { getTestId, queryTestId } from "../testing/queries";
import { press, render, type } from "../testing/render";

const app = (node: ReactNode) => <UIProvider reducedMotion>{node}</UIProvider>;
const submit = () => act(async () => press(getTestId("form-submit")));

describe("RecordForm titled and collapsible sections", () => {
  const schema = z.object({
    name: z.string().min(1),
    billingEmail: z.string().email().optional(),
    taxNumber: z.string().min(3),
    extraNote: z.string().optional(),
  });
  type Name = keyof z.input<typeof schema> & string;

  const fields: RecordFormField<Name>[] = [
    { name: "name", label: "Name", type: "text" },
    { name: "billingEmail", label: "Billing email", type: "email" },
    { name: "taxNumber", label: "Tax number", type: "text" },
    {
      name: "extraNote",
      label: "Extra note",
      type: "text",
      when: ({ name }) => name === "show-extra",
    },
  ];

  const sections: RecordFormSection<Name>[] = [
    { fields: ["name"] },
    { title: "Billing", fields: ["billingEmail"] },
    { title: "Tax and links", collapsed: true, fields: ["taxNumber"] },
    { title: "Conditional", fields: ["extraNote"] },
  ];

  it("renders untitled, static titled, and collapsed sections, toggling open on press", () => {
    render(
      app(
        <RecordForm
          schema={schema}
          fields={fields}
          sections={sections}
          onSubmit={vi.fn()}
        />,
      ),
    );

    expect(getTestId("form-section-0").textContent).toContain("Name");
    expect(getTestId("form-section-1").textContent).toContain("Billing");
    expect(queryTestId("form-section-toggle-1")).toBeNull();

    const toggle = getTestId("form-section-toggle-2");
    expect(toggle.getAttribute("aria-label")).toBe("Tax and links");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    // Conditional section with zero visible fields is omitted until `when` is true.
    expect(queryTestId("form-section-3")).toBeNull();

    press(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");

    press(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    type(getTestId("field-name"), "show-extra");
    expect(getTestId("form-section-3").textContent).toContain("Conditional");
  });

  it("auto-expands a collapsed section when submit validation fails on a field inside it", async () => {
    const onSubmit = vi.fn();
    render(
      app(
        <RecordForm
          schema={schema}
          fields={fields}
          sections={sections}
          initialValues={{ name: "Acme Corp" }}
          onSubmit={onSubmit}
        />,
      ),
    );

    const toggle = getTestId("form-section-toggle-2");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    await submit();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(getTestId("field-wrapper-taxNumber").textContent).toContain(
      "Enter tax number",
    );

    type(getTestId("field-taxNumber"), "123456");
    await submit();
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit).toHaveBeenCalledWith({
      name: "Acme Corp",
      billingEmail: undefined,
      taxNumber: "123456",
      extraNote: undefined,
    });
  });

  it("accepts inline RecordFormField definitions inside sections without a flat fields prop", async () => {
    const onSubmit = vi.fn();
    const inlineSchema = z.object({
      title: z.string().min(1),
      code: z.string().min(1),
    });

    render(
      app(
        <RecordForm
          schema={inlineSchema}
          sections={[
            {
              title: "Basics",
              fields: [{ name: "title", label: "Title", type: "text" }],
            },
            {
              title: "Advanced",
              collapsed: false,
              fields: [{ name: "code", label: "Code", type: "text" }],
            },
          ]}
          onSubmit={onSubmit}
        />,
      ),
    );

    expect(
      getTestId("form-section-toggle-1").getAttribute("aria-expanded"),
    ).toBe("true");
    type(getTestId("field-title"), "Widget");
    type(getTestId("field-code"), "WDG-1");
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({ title: "Widget", code: "WDG-1" });
  });

  it("auto-expands ALL collapsed sections containing invalid fields on submit (not just the first)", async () => {
    const onSubmit = vi.fn();
    const multiSchema = z.object({
      name: z.string().min(1),
      taxNumber: z.string().min(3),
      billingCode: z.string().min(2),
    });
    const multiFields: RecordFormField<"name" | "taxNumber" | "billingCode">[] =
      [
        { name: "name", label: "Name", type: "text" },
        { name: "taxNumber", label: "Tax number", type: "text" },
        { name: "billingCode", label: "Billing code", type: "text" },
      ];
    const multiSections: RecordFormSection<
      "name" | "taxNumber" | "billingCode"
    >[] = [
      { fields: ["name"] },
      { title: "Tax", collapsed: true, fields: ["taxNumber"] },
      { title: "Billing", collapsed: true, fields: ["billingCode"] },
    ];

    render(
      app(
        <RecordForm
          schema={multiSchema}
          fields={multiFields}
          sections={multiSections}
          initialValues={{ name: "Acme Corp" }}
          onSubmit={onSubmit}
        />,
      ),
    );

    const taxToggle = getTestId("form-section-toggle-1");
    const billingToggle = getTestId("form-section-toggle-2");
    expect(taxToggle.getAttribute("aria-expanded")).toBe("false");
    expect(billingToggle.getAttribute("aria-expanded")).toBe("false");

    await submit();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(taxToggle.getAttribute("aria-expanded")).toBe("true");
    expect(billingToggle.getAttribute("aria-expanded")).toBe("true");
    expect(getTestId("field-wrapper-taxNumber").textContent).toContain(
      "Enter tax number",
    );
    expect(getTestId("field-wrapper-billingCode").textContent).toContain(
      "Enter billing code",
    );

    type(getTestId("field-taxNumber"), "123456");
    type(getTestId("field-billingCode"), "B1");
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({
      name: "Acme Corp",
      taxNumber: "123456",
      billingCode: "B1",
    });
  });

  it("closes opened collapsible sections back to their initial collapsed state when form.reset() runs", () => {
    const Harness = () => {
      const form = useRecordForm({
        schema,
        fields,
        initialValues: { name: "Acme" },
        onSubmit: vi.fn(),
      });
      return (
        <>
          <Button testID="trigger-reset" onPress={() => form.reset()}>
            Reset
          </Button>
          <RecordForm
            form={form}
            schema={schema}
            fields={fields}
            sections={sections}
          />
        </>
      );
    };

    render(app(<Harness />));
    const toggle = getTestId("form-section-toggle-2");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    press(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    press(getTestId("trigger-reset"));
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });

  it("supports Zod 4 and Zod 3 .transform() schemas safely without crashing", async () => {
    const onSubmit4 = vi.fn();
    const schema4 = z
      .object({
        kind: z.string(),
        secret: z.string().min(2),
      })
      .transform((v) => ({ ...v, tag: "v4" }));
    render(
      app(
        <RecordForm
          schema={schema4 as any}
          fields={[
            { name: "kind", label: "Kind", type: "text" },
            {
              name: "secret",
              label: "Secret",
              type: "text",
              when: ({ kind }) => kind === "vip",
            },
          ]}
          initialValues={{ kind: "basic" }}
          onSubmit={onSubmit4}
        />,
      ),
    );
    await submit();
    expect(onSubmit4).toHaveBeenCalledWith({
      kind: "basic",
      secret: undefined,
      tag: "v4",
    });

    const onSubmit3 = vi.fn();
    const schema3 = z3
      .object({
        kind: z3.string(),
        secret: z3.string().min(2),
      })
      .transform((v) => ({ ...v, tag: "v3" }));
    const view = render(
      app(
        <RecordForm
          schema={schema3 as any}
          fields={[
            { name: "kind", label: "Kind", type: "text" },
            {
              name: "secret",
              label: "Secret",
              type: "text",
              when: ({ kind }) => kind === "vip",
            },
          ]}
          initialValues={{ kind: "basic" }}
          onSubmit={onSubmit3}
        />,
      ),
    );
    const submitButtons = view.container.querySelectorAll(
      '[data-testid="form-submit"]',
    );
    await act(async () => press(submitButtons[0]));
    expect(onSubmit3).toHaveBeenCalledWith({
      kind: "basic",
      secret: undefined,
      tag: "v3",
    });
  });

  it("keeps full backward compatibility with flat fields and no sections", async () => {
    const onSubmit = vi.fn();
    const flatSchema = z.object({ name: z.string().min(1) });
    render(
      app(
        <RecordForm
          schema={flatSchema}
          fields={[{ name: "name", label: "Name", type: "text" }]}
          onSubmit={onSubmit}
        />,
      ),
    );

    expect(queryTestId("form-section-0")).toBeNull();
    type(getTestId("field-name"), "Flat Form");
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({ name: "Flat Form" });
  });
});
