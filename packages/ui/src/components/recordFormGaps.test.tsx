// @vitest-environment happy-dom
import { act, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { z as z3 } from "zod3";
import {
  Dialog,
  RecordForm,
  UIProvider,
  useRecordForm,
  type AiFillResult,
  type RecordFormField,
  type RecordFormSchema,
} from "../index";
import { getRole, getTestId, queryRole, queryTestId } from "../testing/queries";
import { press, render, renderHook, type } from "../testing/render";
import { getProposals } from "./aiFillModel";
import { applyFormMode, createDraft, validateDraft } from "./recordFormModel";

const app = (node: ReactNode) => <UIProvider reducedMotion>{node}</UIProvider>;
const submit = () => act(async () => press(getTestId("form-submit")));
const valueOf = (id: string) => (getTestId(id) as HTMLInputElement).value;

type ClientName = "kind" | "company" | "site" | "contact";
const clientFields: RecordFormField<ClientName>[] = [
  { name: "kind", label: "Kind", type: "text" },
  {
    name: "company",
    label: "Company",
    type: "text",
    when: (values) => values["kind"] === "business",
  },
  { name: "site", label: "Site", type: "text" },
  { name: "contact", label: "Contact", type: "text", after: "site" },
];

describe("when", () => {
  const shape4 = {
    kind: z.string(),
    company: z.string().min(2),
    site: z.string(),
    contact: z.string(),
  };
  const shape3 = {
    kind: z3.string(),
    company: z3.string().min(2),
    site: z3.string(),
    contact: z3.string(),
  };
  const differs = ({ site, contact }: { site: string; contact: string }) =>
    site === "" || site !== contact;
  const schemas: [string, RecordFormSchema][] = [
    ["Zod 4", z.object(shape4).refine(differs, "Same")],
    ["Zod 3", z3.object(shape3).refine(differs, "Same")],
  ];
  it.each(schemas)("skips a hidden required field in %s", (_name, schema) => {
    const check = (values: Record<string, unknown>) =>
      validateDraft(schema, clientFields, createDraft(clientFields, values));
    const person = check({ kind: "person", company: "X", site: "North" });
    expect(person).toMatchObject({
      success: true,
      data: { kind: "person", site: "North" },
    });
    expect(person.success && (person.data as object)).not.toMatchObject({
      company: expect.anything(),
    });
    expect(check({ kind: "business" })).toMatchObject({
      errors: { company: "Enter company" },
    });
    // The schema's own rules still run.
    expect(check({ kind: "person", site: "A", contact: "A" })).toEqual({
      success: false,
      errors: {},
      formError: "Same",
    });
  });

  it("saves a hidden nullable field as null", () => {
    const fields: RecordFormField[] = [
      { name: "note", label: "Note", type: "text", when: () => false },
    ];
    const schema = z.object({ note: z.string().nullable() });
    expect(validateDraft(schema, fields, { note: "Old" })).toEqual({
      success: true,
      data: { note: null },
    });
  });

  it("shows the field, with what it held, only while it applies", () => {
    render(
      app(
        <RecordForm
          schema={z.object(shape4)}
          fields={clientFields}
          onSubmit={vi.fn()}
        />,
      ),
    );
    expect(queryTestId("field-company")).toBeNull();
    type(getTestId("field-kind"), "business");
    type(getTestId("field-company"), "Tidewater");
    type(getTestId("field-kind"), "person");
    expect(queryTestId("field-company")).toBeNull();
    type(getTestId("field-kind"), "business");
    expect(valueOf("field-company")).toBe("Tidewater");
  });

  it("suggests a hidden field only when the same answer shows it", () => {
    const fields: RecordFormField[] = [clientFields[1]!, clientFields[0]!];
    const suggest = (kind: string) =>
      Object.keys(
        getProposals(
          fields,
          { kind: "", company: "" },
          { fields: { company: { value: "Acme" }, kind: { value: kind } } },
        ).proposals,
      );
    expect(suggest("business")).toEqual(["kind", "company"]);
    expect(suggest("person")).toEqual(["kind"]);
  });

  it("does not wait for a suggestion that is no longer on screen", async () => {
    const onSubmit = vi.fn();
    render(
      app(
        <RecordForm
          schema={z.object(shape4)}
          fields={clientFields}
          initialValues={{ kind: "business", company: "Mine" }}
          onSubmit={onSubmit}
          onAiFill={async () => ({ fields: { company: { value: "Acme" } } })}
        />,
      ),
    );
    type(getTestId("ai-fill-prompt"), "Acme");
    await act(async () => press(getTestId("ai-fill-submit")));
    expect(queryTestId("suggestion-company")).toBeTruthy();
    type(getTestId("field-kind"), "person");
    await submit();
    expect(onSubmit).toHaveBeenCalledOnce();
  });
});

describe("messages on fields that come and go", () => {
  const schema = z.object({
    kind: z.string(),
    company: z.string().min(1),
    site: z.string().min(1),
  });
  const setup = (kind: string) =>
    renderHook(
      () =>
        useRecordForm({
          schema,
          fields: clientFields.slice(0, 3) as RecordFormField<
            "kind" | "company" | "site"
          >[],
          initialValues: { kind },
          onSubmit: vi.fn(),
        }),
      undefined,
    );
  it("shows no message when a field first appears after a failed submit", async () => {
    const form = setup("person");
    await act(async () => void (await form.current.handleSubmit()));
    expect(form.current.errors).toEqual({ site: "Enter site" });
    act(() => form.current.setValue("kind", "business"));
    expect(form.current.errors).toEqual({ site: "Enter site" });
    act(() => form.current.blurField("company"));
    expect(form.current.errors).toHaveProperty("company");
  });

  it("drops the message of a field that hides and comes back", async () => {
    const form = setup("business");
    await act(async () => void (await form.current.handleSubmit()));
    expect(form.current.errors).toHaveProperty("company");
    act(() => form.current.setValue("kind", "person"));
    act(() => form.current.setValue("kind", "business"));
    expect(form.current.errors).toEqual({ site: "Enter site" });
  });

  it("does the same for fields in rows", async () => {
    const form = renderHook(
      () =>
        useRecordForm({
          schema: z.object({
            kind: z.string(),
            lines: z.array(z.object({ text: z.string().min(1) })),
          }),
          fields: [
            { name: "kind", label: "Kind", type: "text" },
            {
              name: "lines",
              label: "Lines",
              kind: "rows",
              when: (values) => values["kind"] === "job",
              fields: [{ name: "text", label: "Text", type: "text" }],
            },
          ],
          initialValues: { kind: "job", lines: [{ text: "" }] },
          onSubmit: vi.fn(),
        }),
      undefined,
    );
    await act(async () => void (await form.current.handleSubmit()));
    expect(form.current.errors).toHaveProperty(["lines.0.text"]);
    act(() => form.current.setValue("kind", ""));
    act(() => form.current.setValue("kind", "job"));
    expect(form.current.errors).toEqual({});
  });
});

describe("after", () => {
  it.each([{ disabledOnEdit: true }, { disabled: true }])(
    "keeps a locked dependent, and what depends on it alone: %o",
    (lock) => {
      const form = renderHook(
        () =>
          useRecordForm({
            schema: z.object({
              site: z.string(),
              code: z.string(),
              bin: z.string(),
              contact: z.string(),
            }),
            mode: "edit",
            fields: [
              { name: "site", label: "Site", type: "text" },
              {
                name: "code",
                label: "Code",
                type: "text",
                after: "site",
                ...lock,
              },
              { name: "bin", label: "Bin", type: "text", after: "code" },
              {
                name: "contact",
                label: "Contact",
                type: "text",
                after: "site",
              },
            ],
            initialValues: {
              site: "North",
              code: "LOCKED-1",
              bin: "B2",
              contact: "Kim",
            },
            onSubmit: vi.fn(),
          }),
        undefined,
      );
      act(() => form.current.setValue("site", "South"));
      expect(form.current.draft).toEqual({
        site: "South",
        code: "LOCKED-1",
        bin: "B2",
        contact: "",
      });
    },
  );

  it("clears dependents and their messages, on a real change only", () => {
    const form = renderHook(
      () =>
        useRecordForm({
          schema: z.object({ site: z.string(), contact: z.string().min(1) }),
          fields: [clientFields[2]!, clientFields[3]!] as RecordFormField<
            "site" | "contact"
          >[],
          initialValues: { site: "North", contact: "Kim" },
          onSubmit: vi.fn(),
        }),
      undefined,
    );
    act(() => form.current.blurField("contact"));
    act(() => form.current.setValue("site", "North"));
    expect(form.current.draft["contact"]).toBe("Kim");
    act(() => form.current.setValue("site", "South"));
    expect(form.current.draft).toEqual({ site: "South", contact: "" });
    expect(form.current.errors).toEqual({});
  });

  it("keeps an edited dependent when AI fills the parent", async () => {
    render(
      app(
        <RecordForm
          schema={z.object({ site: z.string(), contact: z.string() })}
          fields={
            [clientFields[2]!, clientFields[3]!] as RecordFormField<
              "site" | "contact"
            >[]
          }
          onSubmit={vi.fn()}
          aiFill={{ mode: "apply" }}
          onAiFill={async () => ({ fields: { site: { value: "South" } } })}
        />,
      ),
    );
    type(getTestId("field-contact"), "Mine");
    type(getTestId("ai-fill-prompt"), "South");
    await act(async () => press(getTestId("ai-fill-submit")));
    expect(valueOf("field-site")).toBe("South");
    expect(valueOf("field-contact")).toBe("Mine");
  });
});

describe("async options", () => {
  const schema = z.object({ crew: z.string() });
  const form = (field: object) =>
    app(
      <RecordForm
        schema={schema}
        fields={[
          {
            name: "crew",
            label: "Crew",
            type: "select",
            options: [],
            ...field,
          },
        ]}
        initialValues={{ crew: "a" }}
        onSubmit={vi.fn()}
      />,
    );
  it("says why there are no choices, even after a failed submit", async () => {
    render(
      app(
        <RecordForm
          schema={schema}
          fields={[
            {
              name: "crew",
              label: "Crew",
              type: "select",
              options: [],
              optionsError: "Crews are offline.",
            },
          ]}
          onSubmit={vi.fn()}
        />,
      ),
    );
    await submit();
    expect(getTestId("field-wrapper-crew").textContent).toContain(
      "Crews are offline.",
    );
  });

  it("waits, offers a retry, then shows the saved choice", () => {
    const onRetryOptions = vi.fn();
    const view = render(form({ loading: true }));
    expect(getTestId("field-crew").textContent).toContain("Loading…");
    expect(getTestId("field-crew").getAttribute("aria-disabled")).toBe("true");
    view.rerender(form({ optionsError: "Crews are offline.", onRetryOptions }));
    expect(getTestId("field-wrapper-crew").textContent).toContain(
      "Crews are offline.",
    );
    press(getRole("button", "Load crew again"));
    expect(onRetryOptions).toHaveBeenCalledOnce();
    view.rerender(
      form({ options: [{ value: "a", label: "Crew A" }], loading: true }),
    );
    // A refresh does not take the choices away.
    expect(getTestId("field-crew").textContent).toContain("Crew A");
    expect(getTestId("field-crew").getAttribute("aria-disabled")).not.toBe(
      "true",
    );
  });

  it("names a saved combobox value before any search", () => {
    render(
      form({
        type: "combobox",
        options: undefined,
        searchFn: async () => [],
        selectedOptions: [{ value: "a", label: "Crew A" }],
      }),
    );
    expect(getTestId("field-wrapper-crew").textContent).toContain("Crew A");
  });
});

describe("money", () => {
  const schema = z.object({
    price: z.number().int().positive("Enter more than $0"),
    fee: z.number().int().nullable(),
  });
  const fields: RecordFormField<"price" | "fee">[] = [
    { name: "price", label: "Price", kind: "money" },
    { name: "fee", label: "Fee", kind: "money", prefix: "€" },
  ];
  it("shows cents as money and submits whole cents", async () => {
    const onSubmit = vi.fn();
    render(
      app(
        <RecordForm
          schema={schema}
          fields={fields}
          initialValues={{ price: 1999, fee: null }}
          onSubmit={onSubmit}
        />,
      ),
    );
    expect(valueOf("field-price")).toBe("19.99");
    type(getTestId("field-price"), "12,5");
    await submit();
    expect(getTestId("field-wrapper-price").textContent).toContain(
      "Enter an amount like 1,250.50",
    );
    type(getTestId("field-price"), "1,001.15");
    await submit();
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      price: 100115,
      fee: null,
    });
  });

  it("reads a number from AI as cents and text as typed", () => {
    const { proposals } = getProposals(
      fields,
      { price: "", fee: "" },
      { fields: { price: { value: 485000 }, fee: { value: "€12.5" } } },
    );
    expect(proposals["price"]?.value).toBe("4850.00");
    expect(proposals["fee"]?.value).toBe("12.50");
  });
});

describe("note, mode and disabledOnEdit", () => {
  const schema = z.object({ code: z.string().min(1), name: z.string() });
  const form = (mode?: "create" | "edit") =>
    app(
      <RecordForm
        schema={schema}
        mode={mode}
        fields={[
          {
            name: "code",
            label: "Code",
            type: "text",
            disabledOnEdit: true,
            note: (values, now) =>
              now === "edit" ? undefined : `Starts as ${values["name"]}`,
          },
          { name: "name", label: "Name", type: "text", note: "Shown to all." },
        ]}
        initialValues={{ name: "Bay" }}
        onSubmit={vi.fn()}
      />,
    );
  it("follows the values and the mode, and stays beside an error", async () => {
    const view = render(form());
    expect(getTestId("field-code").hasAttribute("readonly")).toBe(false);
    await submit();
    expect(getTestId("field-wrapper-code").textContent).toContain("Enter code");
    expect(getTestId("note-code").textContent).toBe("Starts as Bay");
    expect(getTestId("note-name").textContent).toBe("Shown to all.");
    view.rerender(form("edit"));
    expect(queryTestId("note-code")).toBeNull();
    expect(getTestId("field-code").hasAttribute("readonly")).toBe(true);
    expect(getTestId("field-name").hasAttribute("readonly")).toBe(false);
  });
});

describe("defaultDraft", () => {
  const schema = z.object({ owner: z.string(), rate: z.number() });
  type Defaults = Partial<z.input<typeof schema>>;
  const fields: RecordFormField<"owner" | "rate">[] = [
    { name: "owner", label: "Owner", type: "text" },
    { name: "rate", label: "Rate", kind: "money" },
  ];
  const setup = (mode: "create" | "edit" = "create") =>
    renderHook(
      (defaultDraft: Defaults) =>
        useRecordForm({
          schema,
          fields,
          mode,
          initialValues: { owner: "Nobody" },
          defaultDraft,
          onSubmit: vi.fn(),
        }),
      { rate: undefined } as Defaults,
    );
  it("fills in late defaults without touching what a person set", () => {
    const form = setup();
    expect(form.current.draft).toEqual({ owner: "Nobody", rate: "" });
    act(() => form.current.setValue("owner", "Mine"));
    form.rerender({ owner: "Lee", rate: 9500 });
    expect(form.current.draft).toEqual({ owner: "Mine", rate: "95.00" });
    act(() => form.current.reset());
    expect(form.current).toMatchObject({
      draft: { owner: "Lee", rate: "95.00" },
      isDirty: false,
    });
    form.rerender({ owner: "Kim", rate: 9500 });
    expect(form.current).toMatchObject({
      draft: { owner: "Kim" },
      isDirty: false,
    });
  });

  it("leaves a record alone, both when editing and once saved", async () => {
    const edit = setup("edit");
    edit.rerender({ owner: "Lee" });
    expect(edit.current.draft["owner"]).toBe("Nobody");
    const saved = setup();
    act(() => saved.current.setValue("rate", "5"));
    await act(async () => void (await saved.current.handleSubmit()));
    saved.rerender({ owner: "Lee" });
    expect(saved.current).toMatchObject({
      draft: { owner: "Nobody" },
      isDirty: false,
    });
  });

  it("keeps an AI value, and lets AI refine a late default", async () => {
    const onAiFill = vi
      .fn<() => Promise<AiFillResult>>()
      .mockResolvedValueOnce({ fields: { owner: { value: "Ana" } } })
      .mockResolvedValueOnce({ fields: { rate: { value: 7000 } } });
    const form = (defaultDraft: Defaults) =>
      app(
        <RecordForm
          schema={schema}
          fields={fields}
          defaultDraft={defaultDraft}
          onSubmit={vi.fn()}
          aiFill={{ mode: "apply" }}
          onAiFill={onAiFill}
        />,
      );
    const fill = async () => {
      type(getTestId("ai-fill-prompt"), "Text");
      await act(async () => press(getTestId("ai-fill-submit")));
    };
    const view = render(form({}));
    await fill();
    view.rerender(form({ owner: "Lee", rate: 9500 }));
    expect(valueOf("field-owner")).toBe("Ana");
    expect(valueOf("field-rate")).toBe("95.00");
    await fill();
    expect(valueOf("field-rate")).toBe("70.00");
  });
});

describe("defaultDraft after an undo", () => {
  const schema = z.object({
    owner: z.string(),
    rate: z.number(),
    phone: z.string(),
  });
  type Defaults = Partial<z.input<typeof schema>>;
  const fields: RecordFormField<"owner" | "rate" | "phone">[] = [
    { name: "owner", label: "Owner", type: "text" },
    { name: "rate", label: "Rate", kind: "money" },
    { name: "phone", label: "Phone", type: "text", after: "owner" },
  ];
  type Mode = "review" | "apply";
  const setup = (mode: Mode, answers: AiFillResult[], first: Defaults = {}) => {
    const onAiFill = vi.fn(async () => answers.shift() ?? { fields: {} });
    let dirty = false;
    const form = (defaultDraft: Defaults) =>
      app(
        <RecordForm
          schema={schema}
          fields={fields}
          defaultDraft={defaultDraft}
          onSubmit={vi.fn()}
          aiFill={{ mode }}
          onAiFill={onAiFill}
          renderLayout={({ body, footer, isDirty }) => {
            dirty = isDirty;
            return (
              <>
                {body}
                {footer}
              </>
            );
          }}
        />,
      );
    const view = render(form(first));
    return {
      isDirty: () => dirty,
      arrive: (defaults: Defaults) => view.rerender(form(defaults)),
      fill: async () => {
        type(getTestId("ai-fill-prompt"), "Text");
        await act(async () => press(getTestId("ai-fill-submit")));
      },
    };
  };
  const ana: AiFillResult = { fields: { owner: { value: "Ana" } } };
  const undo: [string, Mode, string][] = [
    ["Undo in review", "review", "Undo"],
    ["Discard all in review", "review", "Discard All"],
    ["Undo in apply", "apply", "Undo"],
  ];
  const pressText = (text: string) => {
    const button = [
      ...document.querySelectorAll<HTMLElement>('button, [role="button"]'),
    ].find((item) => item.textContent?.trim().startsWith(text));
    if (!button) throw new Error(`No button ${text}`);
    press(button);
  };

  it.each(undo)("%s lets a later default in", async (_name, mode, text) => {
    const form = setup(mode, [ana]);
    await form.fill();
    expect(valueOf("field-owner")).toBe("Ana");
    pressText(text);
    expect(valueOf("field-owner")).toBe("");
    form.arrive({ owner: "Lee", rate: 9500 });
    expect(valueOf("field-owner")).toBe("Lee");
    expect(valueOf("field-rate")).toBe("95.00");
    expect(form.isDirty()).toBe(false);
  });

  it.each(undo)(
    "%s brings back a default that came meanwhile",
    async (_name, mode, text) => {
      const form = setup(mode, [ana]);
      await form.fill();
      form.arrive({ owner: "Lee" });
      expect(valueOf("field-owner")).toBe("Ana");
      expect(form.isDirty()).toBe(true);
      pressText(text);
      expect(valueOf("field-owner")).toBe("Lee");
      expect(form.isDirty()).toBe(false);
    },
  );

  it.each(undo)("%s keeps a person's own value", async (_name, mode, text) => {
    const form = setup(mode, [ana]);
    type(getTestId("field-owner"), "Mine");
    await form.fill();
    expect(valueOf("field-owner")).toBe("Ana");
    pressText(text);
    form.arrive({ owner: "Lee" });
    expect(valueOf("field-owner")).toBe("Mine");
  });

  it("goes back to an earlier AI value that was kept", async () => {
    const form = setup("apply", [ana, { fields: { owner: { value: "Bo" } } }]);
    await form.fill();
    await form.fill();
    expect(valueOf("field-owner")).toBe("Bo");
    pressText("Undo");
    form.arrive({ owner: "Lee" });
    expect(valueOf("field-owner")).toBe("Ana");
  });

  it.each(undo)(
    "%s also frees the fields that depend on it",
    async (_name, mode, text) => {
      const form = setup(
        mode,
        [{ fields: { owner: { value: "Ana" }, phone: { value: "2" } } }],
        { phone: "1" },
      );
      await form.fill();
      expect(valueOf("field-phone")).toBe("2");
      pressText(text);
      expect(valueOf("field-phone")).toBe("1");
      form.arrive({ owner: "Lee", phone: "3" });
      expect(valueOf("field-owner")).toBe("Lee");
      expect(valueOf("field-phone")).toBe("3");
      expect(form.isDirty()).toBe(false);
    },
  );

  it("does not count as unsaved after typing something and taking it back", () => {
    const form = setup("review", []);
    type(getTestId("field-owner"), "Temp");
    type(getTestId("field-owner"), "");
    form.arrive({ owner: "Lee" });
    expect(valueOf("field-owner")).toBe("");
    expect(form.isDirty()).toBe(false);
  });
});

describe("footer placement", () => {
  const schema = z.object({ name: z.string().min(1) });
  const fields: RecordFormField<"name">[] = [
    { name: "name", label: "Name", type: "text" },
  ];
  it("pins the buttons outside what scrolls", () => {
    render(
      app(
        <RecordForm
          schema={schema}
          fields={fields}
          onSubmit={vi.fn()}
          pinnedFooter
        />,
      ),
    );
    const form = document.querySelector('[role="form"]');
    const scroller = form?.firstElementChild;
    expect(scroller?.contains(getTestId("field-name"))).toBe(true);
    expect(scroller?.contains(getTestId("form-submit"))).toBe(false);
    expect(form?.contains(getTestId("form-submit"))).toBe(true);
  });

  it("puts its footer in a dialog's dock, and still submits", async () => {
    const onSubmit = vi.fn();
    render(
      app(
        <RecordForm
          schema={schema}
          fields={fields}
          onSubmit={onSubmit}
          renderLayout={({ body, footer, isDirty }) => (
            <Dialog
              visible
              title={isDirty ? "Changed" : "New"}
              onClose={vi.fn()}
              footerDock={footer}
            >
              {body}
            </Dialog>
          )}
        />,
      ),
    );
    expect(
      getTestId("dialog-footer-dock").contains(getTestId("form-submit")),
    ).toBe(true);
    type(getTestId("field-name"), "Bay");
    expect(document.body.textContent).toContain("Changed");
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({ name: "Bay" });
  });
});

describe("rows", () => {
  const makeSchema = () =>
    z.object({
      lines: z
        .array(
          z.object({
            id: z.string().optional(),
            text: z.string().min(1),
            amount: z.number().int(),
          }),
        )
        .min(1),
    });
  const lines: RecordFormField<"lines"> = {
    name: "lines",
    label: "Line items",
    kind: "rows",
    rowLabel: "Line",
    reorderable: true,
    maxRows: 3,
    newRow: { amount: 100 },
    fields: [
      { name: "text", label: "Text", type: "text" },
      { name: "amount", label: "Amount", kind: "money" },
    ],
  };
  const setup = (initial?: z.input<ReturnType<typeof makeSchema>>) => {
    const onSubmit = vi.fn();
    render(
      app(
        <RecordForm
          schema={makeSchema()}
          fields={[lines]}
          initialValues={initial}
          onSubmit={onSubmit}
        />,
      ),
    );
    return onSubmit;
  };

  it("adds, moves and removes rows, and keeps what they do not show", async () => {
    const onSubmit = setup({
      lines: [{ id: "7", text: "Seal", amount: 1999 }],
    });
    press(getRole("button", "Add line"));
    expect(valueOf("field-lines.1.amount")).toBe("1.00");
    type(getTestId("field-lines.1.text"), "Labor");
    press(getRole("button", "Move Line 2 up"));
    expect(valueOf("field-lines.0.text")).toBe("Labor");
    await submit();
    expect(onSubmit).toHaveBeenLastCalledWith({
      lines: [
        { text: "Labor", amount: 100 },
        { id: "7", text: "Seal", amount: 1999 },
      ],
    });
    press(getRole("button", "Remove Line 1"));
    expect(valueOf("field-lines.0.text")).toBe("Seal");
    expect(queryTestId("row-lines.1")).toBeNull();
  });

  it("checks each row, focuses the first problem and follows it", async () => {
    const onSubmit = setup();
    await submit();
    expect(getTestId("field-wrapper-lines").textContent).toContain(
      "Add line items",
    );
    press(getTestId("add-lines"));
    press(getTestId("add-lines"));
    type(getTestId("field-lines.0.text"), "Seal");
    // New rows start without a message.
    expect(getTestId("row-lines.1").textContent).not.toContain("Enter text");
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(getTestId("field-lines.1.text"));
    expect(getTestId("row-lines.0").textContent).not.toContain("Enter text");
    press(getRole("button", "Move Line 2 up"));
    expect(getTestId("row-lines.0").textContent).toContain("Enter text");
    press(getRole("button", "Remove Line 1"));
    expect(getTestId("row-lines.0").textContent).not.toContain("Enter text");
  });

  it("respects minRows and maxRows", () => {
    render(
      app(
        <RecordForm
          schema={makeSchema()}
          fields={[{ ...lines, minRows: 1, maxRows: 2 }]}
          onSubmit={vi.fn()}
        />,
      ),
    );
    expect(queryRole("button", "Remove Line 1")?.hasAttribute("disabled")).toBe(
      true,
    );
    press(getTestId("add-lines"));
    press(getTestId("add-lines"));
    expect(queryTestId("row-lines.2")).toBeNull();
  });

  it("reads row rules in Zod 3, also through optional and default", () => {
    const row = z3.object({
      text: z3.string().min(1),
      due: z3.string().nullable(),
    });
    const fields: RecordFormField[] = [
      {
        name: "lines",
        label: "Line items",
        kind: "rows",
        fields: [
          { name: "text", label: "Text", type: "text" },
          { name: "due", label: "Due", type: "date" },
        ],
      },
    ];
    const check = (schema: RecordFormSchema, lines: object[]) =>
      validateDraft(schema, fields, createDraft(fields, { lines }));
    const loose = z3.object({ lines: z3.array(row).optional() });
    expect(check(loose, [{ text: "Seal" }])).toEqual({
      success: true,
      data: { lines: [{ text: "Seal", due: null }] },
    });
    expect(check(loose, [{}])).toMatchObject({
      errors: { "lines.0.text": "Enter text" },
    });
    const strict = z3.object({ lines: z3.array(row).min(1) });
    expect(check(strict, [])).toMatchObject({
      errors: { lines: "Add line items" },
    });
  });

  it("does not let AI change locked fields in rows", async () => {
    const fields: RecordFormField<"lines">[] = [
      {
        name: "lines",
        label: "Lines",
        kind: "rows",
        newRow: { code: "NEW" },
        fields: [
          { name: "code", label: "Code", type: "text", disabledOnEdit: true },
          { name: "text", label: "Text", type: "text" },
        ],
      },
    ];
    const row = (code: string, text: string) => ({ code, text });
    const suggest = (held: object[], value: object[], locked = true) =>
      getProposals(
        applyFormMode(fields, locked ? "edit" : "create"),
        { lines: held },
        { fields: { lines: { value } } },
      ).proposals["lines"]?.value;
    const held = [row("A", "One"), row("B", "Two")];
    expect(suggest([row("A", "Old")], [row("HACKED", "New")])).toEqual([
      row("A", "New"),
    ]);
    expect(suggest(held, [{ text: "New" }])).toEqual([row("A", "New")]);
    // A row that moved, or whose neighbor went away, keeps its own code.
    expect(suggest(held, [row("B", "2"), row("A", "1")])).toEqual([
      row("B", "2"),
      row("A", "1"),
    ]);
    expect(suggest(held, [row("B", "2"), row("X", "3")])).toEqual([
      row("B", "2"),
      row("NEW", "3"),
    ]);
    expect(suggest(held, [row("X", "3")], false)).toEqual([row("X", "3")]);

    render(
      app(
        <RecordForm
          schema={z.object({
            lines: z.array(z.object({ code: z.string(), text: z.string() })),
          })}
          mode="edit"
          fields={fields}
          initialValues={{ lines: [row("SKU-1", "Old")] }}
          onSubmit={vi.fn()}
          onAiFill={async () => ({
            fields: { lines: { value: [row("HACKED", "New")] } },
          })}
        />,
      ),
    );
    type(getTestId("ai-fill-prompt"), "Text");
    await act(async () => press(getTestId("ai-fill-submit")));
    expect(valueOf("field-lines.0.code")).toBe("SKU-1");
    expect(valueOf("field-lines.0.text")).toBe("New");
  });

  it("turns rows from AI into rows the form can hold", () => {
    const { proposals } = getProposals(
      [lines],
      { lines: [] },
      {
        fields: {
          lines: { value: [{ text: "Seal", amount: 1999 }, { amount: 1.5 }] },
        },
      },
    );
    expect(proposals["lines"]?.value).toEqual([
      { text: "Seal", amount: "19.99" },
      { text: "", amount: "" },
    ]);
  });
});
