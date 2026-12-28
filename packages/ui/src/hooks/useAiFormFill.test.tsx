// @vitest-environment happy-dom
import { act, useState } from "react";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { z } from "zod";
import type { AiFillInput, AiFillResult } from "../components/aiFillModel";
import {
  createDraft,
  type RecordFormDraft,
  type RecordFormField,
} from "../components/recordFormModel";
import {
  AiFillBar,
  RecordForm,
  Text,
  UIProvider,
  useRecordForm,
} from "../index";
import { press, render, renderHook, type } from "../testing/render";
import { useAiFormFill, type AiFormFillMode } from "./useAiFormFill";

type Name = "vendor" | "amount" | "site" | "urgent" | "owner";
const fields: RecordFormField<Name>[] = [
  { name: "vendor", label: "Vendor", type: "text" },
  { name: "amount", label: "Amount", type: "number", prefix: "$" },
  {
    name: "site",
    label: "Site",
    type: "select",
    options: [
      { value: "north", label: "North yard" },
      { value: "south", label: "South yard" },
    ],
  },
  { name: "urgent", label: "Urgent", type: "switch" },
  { name: "owner", label: "Owner", type: "text", disabled: true },
];
const start: RecordFormDraft = {
  vendor: "Summit",
  amount: "",
  site: "north",
  urgent: false,
  owner: "Lee",
};
const result: AiFillResult = {
  fields: {
    vendor: { value: "Tidewater", confidence: 0.9, reason: "From the header" },
    amount: { value: 1250 },
    site: { value: "south" },
    urgent: { value: true },
  },
};
type Fill = (input: AiFillInput) => Promise<AiFillResult>;

const setup = (
  onAiFill: Fill = async () => result,
  extra: {
    mode?: AiFormFillMode;
    initial?: Record<string, unknown>;
    formFields?: RecordFormField<string>[];
    userEditedKeys?: readonly string[];
  } = {},
) => {
  const hook = renderHook(() => {
    const [values, setValues] = useState<Record<string, unknown>>(
      extra.initial ?? start,
    );
    const fill = useAiFormFill({
      fields: extra.formFields ?? fields,
      values,
      onChange: (name, value) =>
        setValues((current) => ({ ...current, [name]: value })),
      onAiFill,
      mode: extra.mode,
      userEditedKeys: extra.userEditedKeys,
    });
    return { values, setValues, fill };
  }, undefined);
  return {
    hook,
    run: async (promptText = " Invoice text ") => {
      act(() => hook.current.fill.setPrompt(promptText));
      await act(async () => void (await hook.current.fill.fill()));
    },
  };
};

describe("useAiFormFill", () => {
  it("shows suggestions in the form and remembers what was there", async () => {
    const onAiFill = vi.fn<Fill>(async () => result);
    const { hook, run } = setup(onAiFill);
    await run();
    expect(onAiFill).toHaveBeenCalledWith(
      { prompt: "Invoice text", currentValues: start, userEditedKeys: [] },
      { signal: expect.any(AbortSignal) },
    );
    expect(hook.current.values).toEqual({
      vendor: "Tidewater",
      amount: "1250",
      site: "south",
      urgent: true,
      owner: "Lee",
    });
    expect(hook.current.fill.pendingCount).toBe(4);
    expect(hook.current.fill.proposals["vendor"]).toEqual({
      value: "Tidewater",
      previousValue: "Summit",
      confidence: 0.9,
      reason: "From the header",
    });
  });

  it("undoes one, accepts one, then accepts the rest", async () => {
    const { hook, run } = setup();
    await run();
    act(() => hook.current.fill.undoField("vendor"));
    act(() => hook.current.fill.acceptField("amount"));
    expect(hook.current.values).toMatchObject({
      vendor: "Summit",
      amount: "1250",
    });
    expect(hook.current.fill.pendingCount).toBe(2);
    act(() => hook.current.fill.acceptAll());
    expect(hook.current.fill.pendingCount).toBe(0);
    expect(hook.current.values).toMatchObject({ site: "south", urgent: true });
  });

  it("discards everything still open", async () => {
    const { hook, run } = setup();
    await run();
    act(() => hook.current.fill.acceptField("vendor"));
    act(() => hook.current.fill.discardAll());
    expect(hook.current.values).toEqual({ ...start, vendor: "Tidewater" });
    expect(hook.current.fill.pendingCount).toBe(0);
  });

  it("skips values that do not fit, unknown fields and disabled ones", async () => {
    const { hook, run } = setup(async () => ({
      fields: {
        vendor: { value: "Summit" },
        amount: { value: "a lot" },
        site: { value: "moon" },
        urgent: { value: "yes" },
        owner: { value: "Kim" },
        other: { value: "x" },
      },
    }));
    await run();
    expect(hook.current.values).toEqual(start);
    expect(hook.current.fill).toMatchObject({
      pendingCount: 0,
      foundNothing: true,
    });
  });

  it("undoes to the person's value after a second fill", async () => {
    const onAiFill = vi
      .fn<Fill>()
      .mockResolvedValueOnce({ fields: { vendor: { value: "First" } } })
      .mockResolvedValueOnce({ fields: { vendor: { value: "Second" } } });
    const { hook, run } = setup(onAiFill);
    await run();
    await run();
    expect(hook.current.values["vendor"]).toBe("Second");
    act(() => hook.current.fill.undoField("vendor"));
    expect(hook.current.values["vendor"]).toBe("Summit");
  });

  it("settles a field that a second fill brings back to its own value", async () => {
    const onAiFill = vi
      .fn<Fill>()
      .mockResolvedValueOnce({ fields: { vendor: { value: "First" } } })
      .mockResolvedValueOnce({ fields: { vendor: { value: "Summit" } } });
    const { hook, run } = setup(onAiFill);
    await run();
    await run();
    expect(hook.current.values["vendor"]).toBe("Summit");
    expect(hook.current.fill.pendingCount).toBe(0);
  });

  it("keeps the form as it was on an error, then retries", async () => {
    const onAiFill = vi
      .fn<Fill>()
      .mockRejectedValueOnce(new Error("The service is busy"))
      .mockResolvedValueOnce(result);
    const { hook, run } = setup(onAiFill);
    await run();
    expect(hook.current.fill).toMatchObject({
      error: "The service is busy",
      isFilling: false,
      pendingCount: 0,
    });
    expect(hook.current.values).toEqual(start);
    act(() => hook.current.fill.setPrompt("changed since"));
    await act(async () => void (await hook.current.fill.retry()));
    expect(onAiFill.mock.lastCall?.[0]).toEqual({
      prompt: "Invoice text",
      currentValues: start,
      userEditedKeys: [],
    });
    expect(hook.current.fill).toMatchObject({ error: null, pendingCount: 4 });
  });

  it("sends attachments and needs some input", async () => {
    const onAiFill = vi.fn<Fill>(async () => result);
    const { hook } = setup(onAiFill);
    await act(async () => void (await hook.current.fill.fill()));
    expect(onAiFill).not.toHaveBeenCalled();
    act(() => hook.current.fill.addAttachment({ id: "1", name: "a.pdf" }));
    act(() => hook.current.fill.addAttachment({ id: "2", name: "b.pdf" }));
    act(() => hook.current.fill.removeAttachment("1"));
    await act(async () => void (await hook.current.fill.fill()));
    expect(onAiFill.mock.calls[0]?.[0]).toMatchObject({
      prompt: "",
      attachments: [{ id: "2", name: "b.pdf" }],
    });
  });

  it("supports unknown/array values on custom fields", async () => {
    const customFields: RecordFormField<string>[] = [
      { name: "tags", label: "Tags", kind: "custom", defaultValue: [] },
    ];
    const { hook, run } = setup(
      async () => ({ fields: { tags: { value: ["urgent", "roof"] } } }),
      { initial: { tags: [] }, formFields: customFields },
    );
    await run("Tag this urgent roof");
    expect(hook.current.values["tags"]).toEqual(["urgent", "roof"]);
  });

  it("updates blank, default, and AI-filled keys on follow-up while preserving userEditedKeys", async () => {
    const onAiFill = vi
      .fn<Fill>()
      .mockResolvedValueOnce({
        fields: {
          vendor: { value: "AI Vendor" },
          amount: { value: 500 },
        },
      })
      .mockResolvedValueOnce({
        fields: {
          vendor: { value: "Overwritten?" },
          amount: { value: 750 },
          site: { value: "south" },
        },
      });
    const { hook, run } = setup(onAiFill, {
      initial: {
        vendor: "",
        amount: "",
        site: "north",
        urgent: false,
        owner: "Lee",
      },
      userEditedKeys: ["site"],
    });
    await run("First turn");
    // External manual edit to vendor protects it on Turn 2.
    act(() =>
      hook.current.setValues((current) => ({
        ...current,
        vendor: "My Vendor",
      })),
    );
    await run("Raise amount and change vendor");
    expect(onAiFill.mock.calls[1]?.[0]).toMatchObject({
      turn: 2,
      userEditedKeys: expect.arrayContaining(["vendor", "site"]),
    });
    expect(hook.current.values).toMatchObject({
      vendor: "My Vendor",
      amount: "750",
      site: "north",
    });
  });

  it("provides apply-then-undo snapshots in apply mode and clears on discardAll", async () => {
    const onAiFill = vi
      .fn<Fill>()
      .mockResolvedValueOnce({
        fields: { vendor: { value: "V1" }, amount: { value: 100 } },
      })
      .mockResolvedValueOnce({ fields: { amount: { value: 200 } } });
    const { hook, run } = setup(onAiFill, { mode: "apply" });
    await run("Turn 1");
    expect(hook.current.fill).toMatchObject({
      pendingCount: 0,
      canUndoApply: true,
      lastAppliedCount: 2,
    });
    await run("Turn 2");
    act(() => void hook.current.fill.undoApply());
    expect(hook.current.values).toMatchObject({ vendor: "V1", amount: "100" });
    act(() => void hook.current.fill.clearUndo());
    expect(hook.current.fill.canUndoApply).toBe(false);

    const reviewSetup = setup(async () => ({
      fields: { vendor: { value: "Temp" } },
    }));
    await reviewSetup.run("Review turn");
    act(() => reviewSetup.hook.current.fill.discardAll());
    expect(reviewSetup.hook.current.fill.canUndoApply).toBe(false);
  });

  it("stores and dismisses structured notices without setting foundNothing", async () => {
    const { hook, run } = setup(async () => ({
      fields: {},
      notices: [
        { id: "n1", kind: "warning", message: "Check total." },
        { id: "n2", kind: "unmatched", message: "PO-999 not found." },
        { id: "n3", kind: "ambiguity", message: "Two matching sites." },
      ],
    }));
    await run("Ambiguous note");
    expect(hook.current.fill.foundNothing).toBe(false);
    expect(hook.current.fill.notices).toHaveLength(3);
    act(() => hook.current.fill.dismissNotice("n2"));
    expect(hook.current.fill.notices.map((n) => n.id)).toEqual(["n1", "n3"]);
  });

  it("fills post-mount loaded records on turn 1 and protects post-turn edits on turn 2", async () => {
    const onAiFill = vi
      .fn<Fill>()
      .mockResolvedValueOnce({
        fields: { vendor: { value: "Apex Ltd" }, amount: { value: 400 } },
      })
      .mockResolvedValueOnce({
        fields: { vendor: { value: "Ignored" }, amount: { value: 900 } },
      });
    const { hook, run } = setup(onAiFill, {
      initial: {
        vendor: "",
        amount: "",
        site: "north",
        urgent: false,
        owner: "Lee",
      },
    });
    // Record arrives asynchronously after mount, before Turn 1.
    act(() =>
      hook.current.setValues((current) => ({
        ...current,
        vendor: "Loaded Vendor",
      })),
    );
    await run("Turn 1");
    expect(onAiFill.mock.calls[0]?.[0]).toEqual({
      prompt: "Turn 1",
      currentValues: {
        vendor: "Loaded Vendor",
        amount: "",
        site: "north",
        urgent: false,
        owner: "Lee",
      },
      userEditedKeys: [],
    });
    expect(hook.current.values).toMatchObject({
      vendor: "Apex Ltd",
      amount: "400",
    });
    // Manual edit after Turn 1 is protected on Turn 2.
    act(() =>
      hook.current.setValues((current) => ({
        ...current,
        vendor: "My Vendor",
      })),
    );
    await run("Turn 2");
    expect(hook.current.values).toMatchObject({
      vendor: "My Vendor",
      amount: "900",
    });
  });

  it("undoes to undefined when a custom field had no initial or default value", async () => {
    const customFields: RecordFormField<"tags">[] = [
      { name: "tags", label: "Tags", kind: "custom" },
    ];
    const onAiFill = vi
      .fn<Fill>()
      .mockResolvedValueOnce({ fields: { tags: { value: ["t1"] } } })
      .mockResolvedValueOnce({ fields: { tags: { value: ["t2"] } } });
    const { hook, run } = setup(onAiFill, {
      initial: {},
      formFields: customFields,
    });
    await run("First tag");
    await run("Second tag");
    expect(hook.current.values["tags"]).toEqual(["t2"]);
    act(() => hook.current.fill.undoField("tags"));
    expect(hook.current.values["tags"]).toBeUndefined();
  });

  it("preserves v0.1.3 string | boolean types while supporting opt-in rich types", () => {
    const checkBackwardCompat = () => {
      const [values, setValues] = useState<Record<string, string | boolean>>({
        a: "",
      });
      useAiFormFill({
        fields: [{ name: "a", label: "A", type: "text" }],
        values,
        onAiFill: async () => ({ fields: {} }),
        onChange: (name, value) => {
          expectTypeOf(value).toEqualTypeOf<string | boolean>();
          setValues((current) => ({ ...current, [name]: value }));
        },
      });
      const explicitHandler = (_name: "a", _value: string | boolean) => {};
      useAiFormFill({
        fields: [{ name: "a", label: "A", type: "text" }],
        values: { a: "" },
        onChange: explicitHandler,
      });
      const schema = z.object({ name: z.string(), tags: z.array(z.string()) });
      const v013Form = useRecordForm({
        schema,
        fields: [
          { name: "name", label: "Name", type: "text" },
          { name: "tags", label: "Tags", kind: "custom" },
        ],
        onSubmit: () => {},
      });
      expectTypeOf(v013Form.draft["name"]).toEqualTypeOf<
        string | boolean | undefined
      >();
      const builtInDraft: Record<string, string | boolean> = createDraft([
        { name: "name", label: "Name", type: "text" },
      ]);
      const richForm = useRecordForm<
        typeof schema,
        { name: string; tags: string[] }
      >({
        schema,
        fields: [
          { name: "name", label: "Name", type: "text" },
          { name: "tags", label: "Tags", kind: "custom" },
        ],
        onSubmit: () => {},
      });
      expectTypeOf(richForm.draft["tags"]).toEqualTypeOf<
        string | boolean | string[] | undefined
      >();
      const [richValues, setRichValues] = useState<Record<string, unknown>>({
        tags: [],
      });
      useAiFormFill({
        fields: [{ name: "tags", label: "Tags", kind: "custom" }],
        values: richValues,
        onChange: (name, value) =>
          setRichValues((current) => ({ ...current, [name]: value })),
      });
      return builtInDraft;
    };
    expect(typeof checkBackwardCompat).toBe("function");
  });
});

describe("AiFillBar notices, undo bar, and composerExtras", () => {
  const byTestId = (id: string) =>
    document.querySelector(`[data-testid="${id}"]`);

  it("renders notices tray, dismisses items, shows composerExtras and undo bar", async () => {
    const Demo = () => {
      const [values, setValues] = useState<Record<string, unknown>>(start);
      const fill = useAiFormFill({
        fields,
        values,
        mode: "apply",
        onChange: (name, value) =>
          setValues((current) => ({ ...current, [name]: value })),
        onAiFill: async () => ({
          fields: { vendor: { value: "Apex" } },
          notices: [
            { id: "warn-1", kind: "warning", message: "Verify address." },
          ],
        }),
      });
      return (
        <UIProvider reducedMotion>
          <AiFillBar
            fill={fill}
            composerExtras={<Text testID="mic-slot">Mic ready</Text>}
          />
          <Text testID="vendor-val">{String(values["vendor"] ?? "")}</Text>
        </UIProvider>
      );
    };
    render(<Demo />);
    expect(byTestId("mic-slot")?.textContent).toBe("Mic ready");
    type(byTestId("ai-fill-prompt"), "Update vendor");
    await act(async () => press(byTestId("ai-fill-submit")));
    expect(byTestId("vendor-val")?.textContent).toBe("Apex");
    expect(byTestId("ai-fill-notices")?.textContent).toContain(
      "Verify address.",
    );
    expect(byTestId("ai-fill-undo-bar")?.textContent).toContain(
      "Applied 1 change",
    );
    press(byTestId("dismiss-notice-warn-1"));
    expect(byTestId("ai-fill-notices")).toBeNull();
    press(byTestId("ai-undo-apply"));
    expect(byTestId("vendor-val")?.textContent).toBe("Summit");
    expect(byTestId("ai-fill-undo-bar")).toBeNull();
  });
});

describe("RecordForm with onAiFill", () => {
  const byTestId = (id: string) =>
    document.querySelector(`[data-testid="${id}"]`);

  it("saves only after a person settles every suggestion", async () => {
    const onSubmit = vi.fn();
    render(
      <UIProvider>
        <RecordForm
          schema={z.object({ vendor: z.string(), amount: z.number() })}
          fields={[
            { name: "vendor", label: "Vendor", type: "text" },
            { name: "amount", label: "Amount", type: "number", prefix: "$" },
          ]}
          initialValues={{ vendor: "Summit", amount: 90 }}
          onSubmit={onSubmit}
          onAiFill={async () => result}
        />
      </UIProvider>,
    );
    type(byTestId("ai-fill-prompt"), "Invoice");
    await act(async () => press(byTestId("ai-fill-submit")));
    expect(byTestId("ai-fill-summary")?.textContent).toBe(
      "2 suggested changes",
    );
    expect(byTestId("suggestion-amount")?.textContent).toContain("Was $90");

    await act(async () => press(byTestId("form-submit")));
    expect(onSubmit).not.toHaveBeenCalled();

    press(byTestId("undo-vendor"));
    // Typing over a suggestion settles it.
    type(byTestId("field-amount"), "1300");
    expect(byTestId("suggestion-amount")).toBeNull();
    await act(async () => press(byTestId("form-submit")));
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      vendor: "Summit",
      amount: 1300,
    });
  });

  it("includes pre-typed fields in turn 1 suggestions and lets Undo restore them", async () => {
    render(
      <UIProvider reducedMotion>
        <RecordForm
          schema={z.object({ vendor: z.string() })}
          fields={[{ name: "vendor", label: "Vendor", type: "text" }]}
          onSubmit={vi.fn()}
          onAiFill={async () => ({
            fields: { vendor: { value: "Apex Ltd" } },
          })}
        />
      </UIProvider>,
    );
    const vendorInput = byTestId("field-vendor") as HTMLInputElement;
    type(vendorInput, "apx");
    type(byTestId("ai-fill-prompt"), "Vendor email");
    await act(async () => press(byTestId("ai-fill-submit")));
    expect(vendorInput.value).toBe("Apex Ltd");
    expect(byTestId("suggestion-vendor")?.textContent).toContain("Was apx");
    press(byTestId("undo-vendor"));
    expect(vendorInput.value).toBe("apx");
  });

  it.each(["review", "apply"] as const)(
    "resets AI fill state after resetOnSubmit in %s mode",
    async (mode) => {
      const onAiFill = vi
        .fn<Fill>()
        .mockResolvedValueOnce({
          fields: { vendor: { value: "Apex" }, amount: { value: 100 } },
        })
        .mockResolvedValueOnce({
          fields: { vendor: { value: "Beacon" }, amount: { value: 250 } },
        });
      render(
        <UIProvider reducedMotion>
          <RecordForm
            schema={z.object({ vendor: z.string(), amount: z.number() })}
            fields={[
              { name: "vendor", label: "Vendor", type: "text" },
              { name: "amount", label: "Amount", type: "number" },
            ]}
            resetOnSubmit
            aiFill={{ mode }}
            onSubmit={vi.fn()}
            onAiFill={onAiFill}
          />
        </UIProvider>,
      );
      type(byTestId("ai-fill-prompt"), "first record");
      await act(async () => press(byTestId("ai-fill-submit")));
      type(byTestId("field-vendor"), "Apex Edited");
      if (mode === "review") press(byTestId("ai-accept-all"));
      await act(async () => press(byTestId("form-submit")));
      expect(byTestId("ai-fill-undo-bar")).toBeNull();
      expect((byTestId("field-vendor") as HTMLInputElement).value).toBe("");

      type(byTestId("ai-fill-prompt"), "second record");
      await act(async () => press(byTestId("ai-fill-submit")));
      expect(onAiFill.mock.calls[1]?.[0]).toEqual({
        prompt: "second record",
        currentValues: { vendor: "", amount: "" },
        userEditedKeys: [],
      });
      expect((byTestId("field-vendor") as HTMLInputElement).value).toBe(
        "Beacon",
      );
      expect((byTestId("field-amount") as HTMLInputElement).value).toBe("250");
    },
  );

  it("resets AI fill state when a controlled form calls reset()", async () => {
    const onAiFill = vi
      .fn<Fill>()
      .mockResolvedValueOnce({
        fields: { vendor: { value: "Apex" } },
      })
      .mockResolvedValueOnce({
        fields: { vendor: { value: "Beacon" } },
      });
    const schema = z.object({ vendor: z.string() });
    const formFields: RecordFormField<"vendor">[] = [
      { name: "vendor", label: "Vendor", type: "text" },
    ];
    let formReset = () => {};
    const Demo = () => {
      const form = useRecordForm({
        schema,
        fields: formFields,
        onSubmit: vi.fn(),
      });
      formReset = form.reset;
      return (
        <UIProvider reducedMotion>
          <RecordForm
            schema={schema}
            fields={formFields}
            form={form}
            aiFill={{ mode: "apply" }}
            onAiFill={onAiFill}
          />
        </UIProvider>
      );
    };
    render(<Demo />);
    type(byTestId("ai-fill-prompt"), "first");
    await act(async () => press(byTestId("ai-fill-submit")));
    expect(byTestId("ai-fill-undo-bar")).toBeTruthy();

    act(() => formReset());
    expect(byTestId("ai-fill-undo-bar")).toBeNull();
    type(byTestId("ai-fill-prompt"), "second");
    await act(async () => press(byTestId("ai-fill-submit")));
    expect(onAiFill.mock.calls[1]?.[0]).toEqual({
      prompt: "second",
      currentValues: { vendor: "" },
      userEditedKeys: [],
    });
    expect((byTestId("field-vendor") as HTMLInputElement).value).toBe("Beacon");
  });

  it("restores userEditedKeys after undoField in review mode", async () => {
    const onAiFill = vi
      .fn<Fill>()
      .mockResolvedValueOnce({
        fields: { vendor: { value: "V1" }, amount: { value: 100 } },
      })
      .mockResolvedValueOnce({
        fields: { vendor: { value: "V2" }, amount: { value: 200 } },
      });
    render(
      <UIProvider reducedMotion>
        <RecordForm
          schema={z.object({ vendor: z.string(), amount: z.number() })}
          fields={[
            { name: "vendor", label: "Vendor", type: "text" },
            { name: "amount", label: "Amount", type: "number" },
          ]}
          onSubmit={vi.fn()}
          onAiFill={onAiFill}
        />
      </UIProvider>,
    );
    type(byTestId("field-vendor"), "mine");
    type(byTestId("ai-fill-prompt"), "first");
    await act(async () => press(byTestId("ai-fill-submit")));
    expect((byTestId("field-vendor") as HTMLInputElement).value).toBe("V1");
    press(byTestId("undo-vendor"));
    expect((byTestId("field-vendor") as HTMLInputElement).value).toBe("mine");

    type(byTestId("ai-fill-prompt"), "follow up");
    await act(async () => press(byTestId("ai-fill-submit")));
    expect(onAiFill.mock.calls[1]?.[0]).toMatchObject({
      turn: 2,
      userEditedKeys: ["vendor"],
    });
    expect((byTestId("field-vendor") as HTMLInputElement).value).toBe("mine");
    expect((byTestId("field-amount") as HTMLInputElement).value).toBe("200");
  });

  it("restores userEditedKeys after undoApply in apply mode", async () => {
    const onAiFill = vi
      .fn<Fill>()
      .mockResolvedValueOnce({ fields: { vendor: { value: "V1" } } })
      .mockResolvedValueOnce({ fields: { vendor: { value: "V2" } } });
    render(
      <UIProvider reducedMotion>
        <RecordForm
          schema={z.object({ vendor: z.string() })}
          fields={[{ name: "vendor", label: "Vendor", type: "text" }]}
          aiFill={{ mode: "apply" }}
          onSubmit={vi.fn()}
          onAiFill={onAiFill}
        />
      </UIProvider>,
    );
    type(byTestId("field-vendor"), "mine");
    type(byTestId("ai-fill-prompt"), "first");
    await act(async () => press(byTestId("ai-fill-submit")));
    expect((byTestId("field-vendor") as HTMLInputElement).value).toBe("V1");
    press(byTestId("ai-undo-apply"));
    expect((byTestId("field-vendor") as HTMLInputElement).value).toBe("mine");

    type(byTestId("ai-fill-prompt"), "follow up");
    await act(async () => press(byTestId("ai-fill-submit")));
    expect(onAiFill.mock.calls[1]?.[0]).toMatchObject({
      turn: 2,
      userEditedKeys: ["vendor"],
    });
    expect((byTestId("field-vendor") as HTMLInputElement).value).toBe("mine");
  });
});
