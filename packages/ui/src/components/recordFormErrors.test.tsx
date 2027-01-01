// @vitest-environment happy-dom
import { act, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { z as z3 } from "zod3";
import {
  RecordForm,
  UIProvider,
  useRecordForm,
  type RecordFormField,
  type RecordFormLayout,
  type RecordFormSchema,
} from "../index";
import { createDeferred } from "../testing/deferred";
import { getTestId } from "../testing/queries";
import { press, render, renderHook, type } from "../testing/render";
import { validateDraft } from "./recordFormModel";

const GENERIC = "Your changes were not saved. Try again.";
const app = (node: ReactNode) => <UIProvider reducedMotion>{node}</UIProvider>;
const submit = () => act(async () => press(getTestId("form-submit")));
const schema = z.object({ name: z.string() });
const fields: RecordFormField<"name">[] = [
  { name: "name", label: "Name", type: "text" },
];
const refuse = async () => {
  throw new Error("Name is taken");
};

describe("formatError", () => {
  it.each([
    ["a message", () => "  Name is taken  ", "Name is taken"],
    ["undefined", () => undefined, GENERIC],
    ["blank text", () => "   ", GENERIC],
    ["nothing at all", undefined, GENERIC],
  ])("with %s", async (_name, formatError, expected) => {
    const form = renderHook(
      () => useRecordForm({ schema, fields, onSubmit: refuse, formatError }),
      undefined,
    );
    await act(() => form.current.handleSubmit());
    expect(form.current.submitError).toBe(expected);
    expect(form.current.isSubmitting).toBe(false);
  });

  it("gets what was thrown, and shows its words in RecordForm", async () => {
    const formatError = vi.fn((error: unknown) => (error as Error).message);
    render(
      app(
        <RecordForm
          schema={schema}
          fields={fields}
          onSubmit={refuse}
          formatError={formatError}
        />,
      ),
    );
    await submit();
    expect(formatError).toHaveBeenCalledExactlyOnceWith(
      new Error("Name is taken"),
    );
    expect(document.body.textContent).toContain("Name is taken");
    expect(document.body.textContent).not.toContain("were not saved");
  });
});

describe("reset while a save runs", () => {
  it.each([
    ["fails", false],
    ["succeeds", false],
    ["succeeds", true],
  ])(
    "ignores that it %s later (resetOnSubmit %s)",
    async (ending, resetOnSubmit) => {
      const old = createDeferred();
      const next = createDeferred();
      const onSubmit = vi
        .fn<() => Promise<void>>()
        .mockReturnValueOnce(old.promise)
        .mockReturnValueOnce(next.promise);
      const form = renderHook(
        () => useRecordForm({ schema, fields, onSubmit, resetOnSubmit }),
        undefined,
      );
      const results: boolean[] = [];
      const save = (name: string) => {
        act(() => form.current.setValue("name", name));
        act(() => {
          void form.current.handleSubmit().then((ok) => results.push(ok));
        });
      };
      save("Old");
      expect(form.current.isSubmitting).toBe(true);
      act(() => form.current.reset());
      const fresh = { isSubmitting: false, isDirty: false, submitError: null };
      expect(form.current).toMatchObject(fresh);

      // A new save may start, and the old one must not unlock or end it.
      save("Next");
      expect(onSubmit).toHaveBeenCalledTimes(2);
      if (ending === "fails") await old.reject("offline");
      else await old.resolve();
      expect(results).toEqual([false]);
      expect(form.current).toMatchObject({
        draft: { name: "Next" },
        isSubmitting: true,
        isDirty: true,
        submitError: null,
      });
      await next.resolve();
      expect(results).toEqual([false, true]);
      expect(form.current).toMatchObject({
        ...fresh,
        draft: { name: resetOnSubmit ? "" : "Next" },
      });
    },
  );
});

describe("extraDirty", () => {
  it("counts as a change without a field edit", () => {
    const form = renderHook(
      (props: { extraDirty?: boolean }) =>
        useRecordForm({ schema, fields, onSubmit: vi.fn(), ...props }),
      {},
    );
    expect(form.current.isDirty).toBe(false);
    form.rerender({ extraDirty: true });
    expect(form.current.isDirty).toBe(true);
    form.rerender({ extraDirty: false });
    expect(form.current.isDirty).toBe(false);
  });

  it("reports to onDirtyChange and renderLayout, and ends with false on unmount", () => {
    const onDirtyChange = vi.fn();
    let layout: RecordFormLayout | undefined;
    const Controlled = ({ extraDirty }: { extraDirty?: boolean }) => {
      const form = useRecordForm({ schema, fields, onSubmit: vi.fn() });
      return (
        <RecordForm
          schema={schema}
          fields={fields}
          form={form as never}
          extraDirty={extraDirty}
          afterSavePending={extraDirty}
          onDirtyChange={onDirtyChange}
          renderLayout={(given) => {
            layout = given;
            return given.body;
          }}
        />
      );
    };
    const view = render(app(<Controlled />));
    expect(onDirtyChange).not.toHaveBeenCalled();
    expect(layout).toMatchObject({ isDirty: false, afterSavePending: false });
    view.rerender(app(<Controlled extraDirty />));
    expect(layout).toMatchObject({ isDirty: true, afterSavePending: true });
    expect(onDirtyChange.mock.calls).toEqual([[true]]);
    // Still one unsaved state, so nothing new to report.
    type(getTestId("field-name"), "Bay");
    view.rerender(app(<Controlled />));
    expect(onDirtyChange.mock.calls).toEqual([[true]]);
    view.rerender(app(null));
    expect(onDirtyChange.mock.calls).toEqual([[true], [false]]);
  });
});

describe("blankAsNull", () => {
  const shape4 = {
    nullable: z.string().min(1).nullable(),
    nullish: z.string().nullish(),
    defaulted: z.string().nullable().default("x"),
    required: z.string(),
    coerced: z.coerce.string(),
    plain: z.string().nullable(),
  };
  const shape3 = {
    nullable: z3.string().min(1).nullable(),
    nullish: z3.string().nullish(),
    defaulted: z3.string().nullable().default("x"),
    required: z3.string(),
    coerced: z3.coerce.string(),
    plain: z3.string().nullable(),
  };
  const schemas: [string, RecordFormSchema][] = [
    ["Zod 4", z.object(shape4)],
    ["Zod 4 with refine", z.object(shape4).refine(() => true)],
    ["Zod 3", z3.object(shape3)],
    ["Zod 3 with refine", z3.object(shape3).refine(() => true)],
  ];
  it.each(schemas)(
    "only turns blank into an allowed null in %s",
    (_n, given) => {
      const names = Object.keys(shape4);
      const custom = names.map((name): RecordFormField => ({
        name,
        label: name,
        kind: "custom",
        blankAsNull: name === "plain" ? undefined : true,
      }));
      const blank = Object.fromEntries(names.map((name) => [name, ""]));
      expect(validateDraft(given, custom, blank)).toEqual({
        success: true,
        data: {
          nullable: null,
          nullish: null,
          defaulted: null,
          required: "",
          coerced: "",
          plain: "",
        },
      });
      const filled = Object.fromEntries(names.map((name) => [name, "a"]));
      expect(validateDraft(given, custom, filled)).toEqual({
        success: true,
        data: filled,
      });
    },
  );

  it.each(schemas)(
    "only fills in a missing null where %s needs one",
    (_n, given) => {
      const check = (name: string) => {
        const field: RecordFormField = {
          name,
          label: name,
          kind: "custom",
          blankAsNull: true,
        };
        const filled = Object.keys(shape4).filter((item) => item !== name);
        const others = filled.map((item): RecordFormField => ({
          name: item,
          label: item,
          kind: "custom",
        }));
        const values = Object.fromEntries(filled.map((item) => [item, "a"]));
        const result = validateDraft(given, [field, ...others], values);
        return result.success
          ? (result.data as Record<string, unknown>)[name]
          : result.errors;
      };
      expect(check("nullable")).toBeNull();
      expect(check("nullish")).toBeUndefined();
      expect(check("defaulted")).toBe("x");
      expect(check("required")).toEqual({ required: "Enter required" });
      expect(check("coerced")).not.toBe("null");
    },
  );
});
