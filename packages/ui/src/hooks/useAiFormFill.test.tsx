// @vitest-environment happy-dom
import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import type { AiFillInput, AiFillResult } from "../components/aiFillModel";
import type {
  RecordFormDraft,
  RecordFormField,
} from "../components/recordFormModel";
import { RecordForm, UIProvider } from "../index";
import { press, render, renderHook, type } from "../testing/render";
import { useAiFormFill } from "./useAiFormFill";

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

const setup = (onAiFill: Fill = async () => result) => {
  const hook = renderHook(() => {
    const [values, setValues] = useState(start);
    const fill = useAiFormFill({
      fields,
      values,
      onChange: (name, value) =>
        setValues((current) => ({ ...current, [name]: value })),
      onAiFill,
    });
    return { values, setValues, fill };
  }, undefined);
  return {
    hook,
    run: async () => {
      act(() => hook.current.fill.setPrompt(" Invoice text "));
      await act(async () => void (await hook.current.fill.fill()));
    },
  };
};

describe("useAiFormFill", () => {
  it("shows suggestions in the form and remembers what was there", async () => {
    const onAiFill = vi.fn<Fill>(async () => result);
    const { hook, run } = setup(onAiFill);
    await run();
    expect(onAiFill).toHaveBeenCalledWith({ prompt: "Invoice text" });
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
    expect(onAiFill).toHaveBeenLastCalledWith({ prompt: "Invoice text" });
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
    expect(onAiFill).toHaveBeenCalledWith({
      prompt: "",
      attachments: [{ id: "2", name: "b.pdf" }],
    });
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
});
