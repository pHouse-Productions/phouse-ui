// @vitest-environment happy-dom
import {
  Drawer,
  FileField,
  RecordForm,
  type FileFieldItem,
  type RecordFormField,
} from "@phouse/ui";
import { act, useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  createDeferred,
  getTestId,
  press,
  queryRole,
  renderApp,
  type,
  wait,
} from "./testing";
import {
  useOperationForm,
  type OperationForm,
  type UseOperationFormOptions,
} from "./useOperationForm";

const QuoteSchema = z.object({ site: z.string().min(2, "Name the site") });
const fields: RecordFormField<"site">[] = [
  { name: "site", label: "Site", type: "text" },
];
type Options = Partial<UseOperationFormOptions<typeof QuoteSchema, string>>;

const mutationFn = vi.fn<(values: { site: string }) => Promise<string>>();
let operation: OperationForm<typeof QuoteSchema, string>;
let uploading: ReturnType<typeof createDeferred<string>>;
beforeEach(() => {
  mutationFn.mockReset().mockResolvedValue("Q-1");
  uploading = createDeferred();
});

const Screen = (options: Options) => {
  const [files, setFiles] = useState<readonly FileFieldItem<string>[]>([]);
  operation = useOperationForm({
    schema: QuoteSchema,
    fields,
    mutationFn,
    isExtraDirty: files.length > 0,
    ...options,
    onSuccess: (result, values) => {
      setFiles([]);
      options.onSuccess?.(result, values);
    },
  });
  return (
    <Drawer
      visible
      onClose={() => undefined}
      title="New quote"
      dirty={operation.isDirty}
    >
      <RecordForm {...operation.formProps}>
        <FileField<string>
          value={files}
          onValueChange={setFiles}
          upload={() => uploading.promise}
          onPickFiles={async () => [{ name: "a.pdf" }]}
          onBusy={operation.onBusy}
        />
      </RecordForm>
      {operation.guard.dialog}
    </Drawer>
  );
};
const field = (): HTMLInputElement => {
  const element = getTestId("field-site");
  if (!(element instanceof HTMLInputElement)) throw new Error("Not an input");
  return element;
};
const submit = async () => {
  press(getTestId("form-submit"));
  await wait();
};
const alerts = () =>
  [...document.querySelectorAll('[role="alert"]')].map(
    (element) => element.textContent,
  );

describe("useOperationForm", () => {
  it("passes defaults and the mode on to the form", () => {
    const locked: typeof fields = [
      { name: "site", label: "Site", type: "text", disabledOnEdit: true },
    ];
    renderApp(<Screen fields={locked} defaultDraft={{ site: "Harbor" }} />);
    expect(field().value).toBe("Harbor");
    expect(field().hasAttribute("readonly")).toBe(false);
    renderApp(
      <Screen
        fields={locked}
        mode="edit"
        initialValues={{ site: "Alder" }}
        defaultDraft={{ site: "Harbor" }}
      />,
    );
    const [, edited] = document.querySelectorAll<HTMLInputElement>(
      '[data-testid="field-site"]',
    );
    expect(edited?.value).toBe("Alder");
    expect(edited?.hasAttribute("readonly")).toBe(true);
  });

  it("checks, saves once, starts over and tells the screen", async () => {
    const onSuccess = vi.fn();
    const { client } = renderApp(
      <Screen onSuccess={onSuccess} invalidateKeys={[["quotes"]]} />,
    );
    const invalidate = vi.spyOn(client, "invalidateQueries");
    await submit();
    expect(alerts()).toEqual(["Name the site"]);
    expect(mutationFn).not.toHaveBeenCalled();
    expect(operation.isDirty).toBe(false);
    type(field(), "Dock");
    expect(operation.isDirty).toBe(true);
    act(() => {
      getTestId("form-submit").click();
      getTestId("form-submit").click();
    });
    await wait();
    expect(mutationFn).toHaveBeenCalledOnce();
    expect(onSuccess).toHaveBeenCalledExactlyOnceWith("Q-1", { site: "Dock" });
    expect(invalidate).toHaveBeenCalledExactlyOnceWith({
      queryKey: ["quotes"],
    });
    expect(field().value).toBe("");
    expect(operation.isDirty).toBe(false);
  });

  it("keeps the saved values for an edit form", async () => {
    renderApp(
      <Screen resetOnSuccess={false} initialValues={{ site: "Mill" }} />,
    );
    type(field(), "Dock");
    await submit();
    expect(field().value).toBe("Dock");
    expect(operation.isDirty).toBe(false);
  });

  it("waits for files, and counts them as unsaved", async () => {
    renderApp(<Screen />);
    type(field(), "Dock");
    press(getTestId("file-field"));
    await wait();
    expect(operation).toMatchObject({ isBusy: true, canSubmit: false });
    await submit();
    let saved = true;
    await act(async () => {
      saved = await operation.submit();
    });
    expect(saved).toBe(false);
    expect(mutationFn).not.toHaveBeenCalled();
    await uploading.resolve("url");
    expect(operation.isBusy).toBe(false);
    await submit();
    expect(mutationFn).toHaveBeenCalledOnce();
    expect(operation.isDirty).toBe(false);
  });

  it("puts the server's messages on their fields until someone edits them", async () => {
    mutationFn.mockRejectedValueOnce(
      Object.assign(new Error("Invalid"), {
        fieldErrors: { site: ["That site is closed"] },
      }),
    );
    renderApp(<Screen />);
    type(field(), "Dock");
    await submit();
    expect(alerts()).toEqual([
      "That site is closed",
      "Check the marked fields.",
    ]);
    expect(field().value).toBe("Dock");
    expect(document.activeElement).toBe(field());
    type(field(), "Mill");
    expect(alerts()).toEqual([]);
    await submit();
    expect(mutationFn).toHaveBeenCalledTimes(2);
  });

  it("clears the server's messages about rows when the rows change", async () => {
    const schema = z.object({
      lines: z.array(z.object({ amount: z.string() })),
      linesNote: z.string(),
    });
    let rows: OperationForm<typeof schema, string> | undefined;
    const Rows = () => {
      rows = useOperationForm<typeof schema, string>({
        schema,
        fields: [
          {
            name: "lines",
            label: "Lines",
            kind: "rows",
            fields: [{ name: "amount", label: "Amount", type: "text" }],
          },
          { name: "linesNote", label: "Note", type: "text" },
        ],
        initialValues: { lines: [{ amount: "9" }] },
        mutationFn: () =>
          Promise.reject(
            Object.assign(new Error("Invalid"), {
              fieldErrors: {
                "lines.0.amount": ["Too high"],
                linesNote: ["Too short"],
              },
            }),
          ),
      });
      return null;
    };
    renderApp(<Rows />);
    await act(async () => void (await rows?.submit()));
    await wait();
    expect(rows?.form.errors).toEqual({
      "lines.0.amount": "Too high",
      linesNote: "Too short",
    });
    act(() => rows?.form.setValue("lines", [{ amount: "5" }]));
    expect(rows?.form.errors).toEqual({ linesNote: "Too short" });
  });

  it("shows other server errors in their own words", async () => {
    mutationFn.mockRejectedValueOnce(new Error("The server is down"));
    renderApp(<Screen />);
    type(field(), "Dock");
    await submit();
    expect(alerts()).toEqual(["The server is down"]);
    expect(operation.isDirty).toBe(true);
  });

  it("asks before it is closed or left, but not right after a save", async () => {
    const answers: boolean[] = [];
    const unload = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    renderApp(<Screen guard onSuccess={() => void answers.push(unload())} />);
    type(field(), "Dock");
    expect(unload()).toBe(true);
    press(getTestId("overlay-backdrop"));
    await wait();
    expect(queryRole("alertdialog", "Discard your changes?")).toBeDefined();
    press(queryRole("button", "Keep editing"));
    await wait(200);
    await submit();
    expect(answers).toEqual([false]);
    expect(unload()).toBe(false);
  });
});
