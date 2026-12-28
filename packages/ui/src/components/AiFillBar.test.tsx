// @vitest-environment happy-dom
import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AiFillBar,
  Dialog,
  Text,
  UIProvider,
  useAiFormFill,
  type AiFillBarOptions,
  type AiFillInput,
  type AiFillResult,
  type RecordFormField,
  type UseAiFormFillOptions,
} from "../index";
import { createDeferred } from "../testing/deferred";
import { getRole, getTestId, queryTestId } from "../testing/queries";
import { press, pressKey, render, renderHook, type } from "../testing/render";

type Values = Record<string, unknown>;
const fields: RecordFormField<string>[] = [
  { name: "contact", label: "Contact", type: "text", after: "site" },
  { name: "site", label: "Site", type: "text" },
  { name: "note", label: "Note", type: "text" },
];

/** A form that clears the contact when the site changes, as real ones do. */
const useSiteForm = (
  options: Partial<UseAiFormFillOptions<string, Values>> & { initial?: Values },
) => {
  const { initial, ...rest } = options;
  const [values, setValues] = useState<Values>(
    initial ?? { site: "", contact: "", note: "" },
  );
  const setValue = (name: string, value: unknown) =>
    setValues((current) => ({
      ...current,
      ...(name === "site" && { contact: "" }),
      [name]: value,
    }));
  const fill = useAiFormFill<string, Values>({
    fields,
    values,
    onChange: setValue,
    ...rest,
  });
  return { values, setValue, fill };
};
type Options = Parameters<typeof useSiteForm>[0];
const answers = (...results: AiFillResult[]) => {
  const onAiFill = vi.fn<(input: AiFillInput) => Promise<AiFillResult>>();
  for (const result of results) onAiFill.mockResolvedValueOnce(result);
  return onAiFill;
};
const suggest = (values: Values): AiFillResult => ({
  fields: Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, { value }]),
  ),
});
const setup = (options: Options) => {
  const hook = renderHook(useSiteForm, options);
  return {
    hook,
    run: () =>
      act(async () => void (await hook.current.fill.fill("Some text"))),
  };
};

describe("dependent fields", () => {
  it.each(["review", "apply"] as const)(
    "fills the parent first, and undoes both in %s mode",
    async (mode) => {
      const initial = { site: "North", contact: "Kim", note: "" };
      const { hook, run } = setup({
        mode,
        initial,
        onAiFill: answers(suggest({ contact: "Ana", site: "South" })),
      });
      await run();
      expect(hook.current.values).toMatchObject({
        site: "South",
        contact: "Ana",
      });
      act(() => {
        if (mode === "apply") hook.current.fill.undoApply();
        else hook.current.fill.undoField("site");
      });
      expect(hook.current.values).toEqual(initial);
      expect(hook.current.fill.pendingCount).toBe(0);
    },
  );

  it("keeps a dependent a person edited, also on undo", async () => {
    const { hook, run } = setup({
      mode: "apply",
      initial: { site: "North", contact: "", note: "" },
      onAiFill: answers(suggest({ site: "South" })),
    });
    act(() => {
      hook.current.fill.markUserEdited("contact");
      hook.current.setValue("contact", "Mine");
    });
    await run();
    expect(hook.current.values).toMatchObject({
      site: "South",
      contact: "Mine",
    });
    act(() => void hook.current.fill.undoApply());
    expect(hook.current.values).toMatchObject({
      site: "North",
      contact: "Mine",
    });
  });

  it("brings back a dependent that the form cleared", async () => {
    const initial = { site: "North", contact: "Kim", note: "" };
    const { hook, run } = setup({
      initial,
      onAiFill: answers(suggest({ site: "South" })),
    });
    await run();
    expect(hook.current.values["contact"]).toBe("");
    act(() => hook.current.fill.undoField("site"));
    expect(hook.current.values).toEqual(initial);
  });

  it("keeps a dependent that the suggestion confirms", async () => {
    const { hook, run } = setup({
      initial: { site: "North", contact: "Kim", note: "" },
      onAiFill: answers(suggest({ site: "South", contact: "Kim" })),
    });
    await run();
    expect(hook.current.values).toMatchObject({
      site: "South",
      contact: "Kim",
    });
  });
});

describe("mapValue", () => {
  it("rejects with null, without locking the field", async () => {
    const mapValue = vi.fn<NonNullable<Options["mapValue"]>>(
      ({ name, value, values }) =>
        name === "contact" && values["site"] !== "South" ? null : { value },
    );
    const { hook, run } = setup({
      mapValue,
      mode: "apply",
      onAiFill: answers(
        suggest({ contact: "Ana" }),
        suggest({ contact: "Ana", site: "South" }),
      ),
    });
    await run();
    expect(hook.current.values["contact"]).toBe("");
    expect(hook.current.fill.aiFilledKeys.has("contact")).toBe(false);
    expect(hook.current.fill.foundNothing).toBe(true);
    // The parent accepted in the same turn counts.
    await run();
    expect(hook.current.values).toMatchObject({
      site: "South",
      contact: "Ana",
    });
  });

  it("accepts an explicit null, changed or not", async () => {
    const tags: RecordFormField<string>[] = [
      { name: "a", label: "A", kind: "custom" },
      { name: "b", label: "B", kind: "custom" },
    ];
    const { hook, run } = setup({
      fields: tags,
      initial: { a: "x", b: null },
      mode: "apply",
      mapValue: ({ value }) => ({ value: value === "none" ? null : value }),
      onAiFill: answers(suggest({ a: "none", b: "none" })),
    });
    await run();
    expect(hook.current.values).toEqual({ a: null, b: null });
    expect([...hook.current.fill.aiFilledKeys]).toEqual(["a", "b"]);
    expect(hook.current.fill.lastAppliedCount).toBe(1);
  });
});

describe("requests", () => {
  it("sends the form and the edited keys on the first turn", async () => {
    const onAiFill = answers(suggest({}));
    const { hook, run } = setup({ onAiFill });
    act(() => {
      hook.current.fill.markUserEdited("note");
      hook.current.setValue("note", "Mine");
    });
    await run();
    expect(onAiFill.mock.calls[0]?.[0]).toEqual({
      prompt: "Some text",
      currentValues: { site: "", contact: "", note: "Mine" },
      userEditedKeys: ["note"],
    });
  });

  it("cancels, ignores the late answer and can start again", async () => {
    const late = createDeferred<AiFillResult>();
    let signal: AbortSignal | undefined;
    const onAiFill = vi
      .fn<NonNullable<Options["onAiFill"]>>()
      .mockImplementationOnce((_input, context) => {
        signal = context.signal;
        return late.promise;
      })
      .mockResolvedValueOnce(suggest({ site: "South" }));
    const { hook, run } = setup({ onAiFill });
    act(() => hook.current.fill.setPrompt("Keep me"));
    await act(async () => void hook.current.fill.fill());
    act(() => hook.current.fill.cancel());
    expect(signal?.aborted).toBe(true);
    await late.resolve(suggest({ site: "Late" }));
    expect(hook.current.values["site"]).toBe("");
    expect(hook.current.fill).toMatchObject({
      isFilling: false,
      prompt: "Keep me",
      error: null,
    });
    await run();
    expect(hook.current.values["site"]).toBe("South");
  });
});

const Bar = ({
  form = {},
  ...bar
}: { form?: Options } & Partial<AiFillBarOptions>) => {
  const { values, fill } = useSiteForm(form);
  return (
    <>
      <AiFillBar fill={fill} {...bar} />
      <Text testID="values">{JSON.stringify(values)}</Text>
    </>
  );
};
const app = (node: React.ReactNode) => (
  <UIProvider reducedMotion>{node}</UIProvider>
);

describe("AiFillBar", () => {
  it("opens from its button, sends on Enter and closes on Escape", async () => {
    const onExpandedChange = vi.fn();
    const onAiFill = answers(suggest({ site: "South" }));
    render(
      app(
        <Bar
          form={{ onAiFill }}
          collapsible
          onExpandedChange={onExpandedChange}
        />,
      ),
    );
    expect(queryTestId("ai-fill-prompt")).toBeNull();
    press(getTestId("ai-fill-trigger"));
    expect(getTestId("ai-fill-trigger").getAttribute("aria-expanded")).toBe(
      "true",
    );
    expect(document.activeElement).toBe(getTestId("ai-fill-prompt"));
    type(getTestId("ai-fill-prompt"), "South yard");
    await act(async () => pressKey("Enter", getTestId("ai-fill-prompt")));
    expect(onAiFill).toHaveBeenCalledOnce();
    act(() => getTestId("ai-fill-prompt").focus());
    pressKey("Escape", getTestId("ai-fill-prompt"));
    expect(queryTestId("ai-fill-prompt")).toBeNull();
    expect(document.activeElement).toBe(getTestId("ai-fill-trigger"));
    expect(onExpandedChange.mock.calls).toEqual([[true], [false]]);
    // What still needs a decision stays in view.
    expect(getTestId("ai-fill-summary").textContent).toBe("1 suggested change");
  });

  it("closes before the dialog around it", () => {
    const onClose = vi.fn();
    render(
      app(
        <Dialog visible onClose={onClose} title="New job">
          <Bar collapsible defaultExpanded />
        </Dialog>,
      ),
    );
    act(() => getTestId("ai-fill-prompt").focus());
    pressKey("Escape", getTestId("ai-fill-prompt"));
    expect(queryTestId("ai-fill-prompt")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    pressKey("Escape");
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("follows expanded when the owner controls it", () => {
    const onExpandedChange = vi.fn();
    const view = (expanded: boolean) =>
      app(
        <Bar
          collapsible
          expanded={expanded}
          onExpandedChange={onExpandedChange}
        />,
      );
    const { rerender } = render(view(false));
    press(getTestId("ai-fill-trigger"));
    expect(onExpandedChange).toHaveBeenCalledWith(true);
    expect(queryTestId("ai-fill-prompt")).toBeNull();
    rerender(view(true));
    expect(getTestId("ai-fill-prompt")).toBeTruthy();
  });

  it("stays open without collapsible, where Enter adds a line", async () => {
    const onAiFill = answers(suggest({}));
    render(app(<Bar form={{ onAiFill }} />));
    expect(queryTestId("ai-fill-trigger")).toBeNull();
    type(getTestId("ai-fill-prompt"), "Line one");
    await act(async () => pressKey("Enter", getTestId("ai-fill-prompt")));
    expect(onAiFill).not.toHaveBeenCalled();
  });

  it("sends nothing and keeps attachments while disabled", async () => {
    const onAiFill = answers(suggest({}));
    const view = (disabled: boolean) =>
      app(
        <Bar
          form={{ onAiFill }}
          collapsible
          defaultExpanded
          disabled={disabled}
          samples={[
            {
              label: "Sample",
              prompt: "Hi",
              attachments: [{ id: "1", name: "quote.pdf" }],
            },
          ]}
        />,
      );
    const { rerender } = render(view(false));
    press(getTestId("ai-fill-sample"));
    rerender(view(true));
    await act(async () => pressKey("Enter", getTestId("ai-fill-prompt")));
    expect(onAiFill).not.toHaveBeenCalled();
    press(getRole("button", "Remove quote.pdf"));
    expect(getRole("list", "Attachments").textContent).toContain("quote.pdf");
    rerender(view(false));
    await act(async () => pressKey("Enter", getTestId("ai-fill-prompt")));
    expect(onAiFill).toHaveBeenCalledOnce();
  });

  it("shows Cancel while filling, and an action on each attachment", async () => {
    render(
      app(
        <Bar
          form={{ onAiFill: () => new Promise(() => undefined) }}
          samples={[
            {
              label: "Sample",
              prompt: "Hi",
              attachments: [{ id: "1", name: "quote.pdf" }],
            },
          ]}
          renderAttachmentAction={({ name }) => <Text>{`Save ${name}`}</Text>}
        />,
      ),
    );
    expect(queryTestId("ai-fill-cancel")).toBeNull();
    press(getTestId("ai-fill-sample"));
    expect(getRole("list", "Attachments").textContent).toContain(
      "Save quote.pdf",
    );
    await act(async () => press(getTestId("ai-fill-submit")));
    press(getTestId("ai-fill-cancel"));
    expect(queryTestId("ai-fill-cancel")).toBeNull();
  });

  it("fills a picked candidate, and keeps the choice when it is rejected", async () => {
    const onAiFill = answers({
      fields: {},
      ambiguous: [
        {
          field: "site",
          candidates: [
            { value: "n", label: "North yard", detail: "Mill Road" },
            { value: "s", label: "South yard" },
          ],
        },
      ],
    });
    render(
      app(
        <Bar
          form={{
            onAiFill,
            mapValue: ({ value }) =>
              value === "n" ? null : { value: "South" },
          }}
        />,
      ),
    );
    type(getTestId("ai-fill-prompt"), "The yard");
    await act(async () => press(getTestId("ai-fill-submit")));
    const choice = () => getRole("group", "Which site?");
    press(getRole("button", "North yard · Mill Road"));
    expect(choice().textContent).toContain("North yard cannot be used here.");
    expect(getTestId("values").textContent).toContain('"site":""');
    press(getRole("button", "South yard"));
    expect(queryTestId("ai-fill-ambiguous")).toBeNull();
    expect(getTestId("values").textContent).toContain('"site":"South"');
    // Picked by a person, so nothing is left to review. Undo still works.
    expect(queryTestId("ai-fill-summary")).toBeNull();
    press(getTestId("ai-undo-apply"));
    expect(getTestId("values").textContent).toContain('"site":""');
  });
});
