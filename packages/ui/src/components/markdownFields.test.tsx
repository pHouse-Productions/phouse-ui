// @vitest-environment happy-dom
import { act, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { z as z3 } from "zod3";
import {
  MarkdownView,
  RecordDetailView,
  RecordForm,
  RecordShell,
  resolveFields,
  UIProvider,
  useRecordForm,
  validateDraft,
  type DetailMetadata,
  type RecordFormField,
  type UIProviderProps,
} from "../index";
import { getTestId, wait } from "../testing/queries";
import { press, render, renderHook, type } from "../testing/render";

const app = (node: ReactNode, props?: Partial<UIProviderProps>) => (
  <UIProvider reducedMotion {...props}>
    {node}
  </UIProvider>
);
const help = "Markdown works here.";

const NoteSchema = z.object({
  title: z.string(),
  body: z.string().max(200).meta({ markdown: true }).default(""),
});
const fields: RecordFormField<"title" | "body">[] = [
  { name: "title", label: "Title" },
  { name: "body", label: "Body" },
];
const source = "  - one\n  - two  \n";

describe("resolveFields", () => {
  it("fills in a missing type and leaves the rest alone", () => {
    const [title, body] = resolveFields(NoteSchema, fields);
    expect(title).toMatchObject({ type: "text" });
    expect(title?.fullWidth).toBeUndefined();
    expect(body).toMatchObject({ type: "markdown", fullWidth: true });
    const typed: RecordFormField[] = [
      { name: "body", label: "Body", type: "text" },
      { name: "title", label: "Title", kind: "money" },
      { name: "other", label: "Other", kind: "custom" },
    ];
    expect(resolveFields(NoteSchema, typed)).toBe(typed);
  });

  it("keeps an explicit width", () => {
    const [body] = resolveFields(NoteSchema, [
      { name: "body", label: "Body", fullWidth: false },
    ]);
    expect(body).toMatchObject({ type: "markdown", fullWidth: false });
  });

  it("reads the schema of a row", () => {
    const schema = z.object({ lines: z.array(NoteSchema).default([]) });
    const rows: RecordFormField[] = [
      {
        name: "lines",
        label: "Lines",
        kind: "rows",
        fields: [
          { name: "title", label: "Title" },
          { name: "body", label: "Body" },
        ],
      },
    ];
    expect(resolveFields(schema, rows)).toMatchObject([
      { fields: [{ type: "text" }, { type: "markdown" }] },
    ]);
    const draft = { lines: [{ title: " A ", body: source }] };
    expect(validateDraft(schema, rows, draft)).toEqual({
      success: true,
      data: { lines: [{ title: "A", body: source }] },
    });
  });

  it("gives text in Zod 3, where an explicit type still works", () => {
    const schema = z3.object({ title: z3.string(), body: z3.string() });
    const [title, body] = resolveFields(schema, [
      { name: "title", label: "Title" },
      { name: "body", label: "Body", type: "markdown" },
    ] satisfies RecordFormField[]);
    expect([title?.type, body?.type]).toEqual(["text", "markdown"]);
  });
});

describe("Markdown in a RecordForm", () => {
  const mount = (
    given: RecordFormField<"title" | "body">[],
    onSubmit: (values: z.output<typeof NoteSchema>) => void = vi.fn(),
  ) =>
    render(
      app(
        <RecordForm
          schema={NoteSchema}
          fields={given}
          columns={{ sm: 2 }}
          onSubmit={onSubmit}
        />,
      ),
    ).container;
  const tagOf = (id: string) => getTestId(id).tagName;

  it("draws an annotated field as a text area with a hint", () => {
    const container = mount(fields);
    expect(tagOf("field-title")).toBe("INPUT");
    expect(tagOf("field-body")).toBe("TEXTAREA");
    expect(container.textContent?.split(help)).toHaveLength(2);
  });

  it("lets an explicit type win both ways", () => {
    const container = mount([
      { name: "title", label: "Title", type: "markdown" },
      { name: "body", label: "Body", type: "text" },
    ]);
    expect(tagOf("field-title")).toBe("TEXTAREA");
    expect(tagOf("field-body")).toBe("INPUT");
    expect(container.textContent).toContain(help);
  });

  it("keeps the caller's hint, also an empty one", () => {
    const own = mount([
      { name: "body", label: "Body", helperText: "Say why." },
    ]);
    expect(own.textContent).toContain("Say why.");
    expect(own.textContent).not.toContain(help);
    const none = mount([{ name: "body", label: "Body", helperText: "" }]);
    expect(none.textContent).not.toContain(help);
  });

  it("saves the text as it was typed", async () => {
    const onSubmit = vi.fn();
    mount(fields, onSubmit);
    type(getTestId("field-title"), " A ");
    type(getTestId("field-body"), source);
    await act(async () => press(getTestId("form-submit")));
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      title: "A",
      body: source,
    });
  });

  it("starts a new line with Return, where one line of text submits", () => {
    const onSubmit = vi.fn();
    mount(fields, onSubmit);
    const pressReturn = (id: string) => {
      const event = new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      });
      act(() => void getTestId(id).dispatchEvent(event));
      return event.defaultPrevented;
    };
    expect(pressReturn("field-body")).toBe(false);
    expect(pressReturn("field-title")).toBe(true);
  });
});

describe("useRecordForm with Markdown", () => {
  it("knows what changed and does not trim", async () => {
    const onSubmit = vi.fn();
    const hook = renderHook(useRecordForm<typeof NoteSchema>, {
      schema: NoteSchema,
      fields,
      initialValues: { title: "A", body: "**Old**" },
      onSubmit,
    });
    expect(hook.current.isDirty).toBe(false);
    act(() => hook.current.setValue("body", "**Old** "));
    expect(hook.current.isDirty).toBe(true);
    await act(async () => void (await hook.current.handleSubmit()));
    expect(onSubmit).toHaveBeenCalledWith({ title: "A", body: "**Old** " });
    expect(hook.current.isDirty).toBe(false);
    act(() => hook.current.setValue("body", "**Old**"));
    expect(hook.current.isDirty).toBe(true);
  });

  it("uses the schema's default for a blank field", () => {
    expect(
      validateDraft(NoteSchema, fields, { title: "A", body: " \n" }),
    ).toEqual({ success: true, data: { title: "A", body: "" } });
  });
});

describe.each([
  ["RecordDetailView", RecordDetailView],
  ["RecordShell", RecordShell],
] as const)("Markdown in a %s", (_name, View) => {
  const mount = (metadata: DetailMetadata[], schema?: unknown) =>
    render(
      app(
        <View title="Note" actions={[]} metadata={metadata} schema={schema} />,
      ),
    ).container;
  const listItems = (container: HTMLElement) =>
    container.querySelectorAll('[role="listitem"]').length;
  const body = { name: "body", label: "Body", value: "- one\n- two" };

  it("draws an annotated field, and no other", () => {
    expect(listItems(mount([body], NoteSchema))).toBe(2);
    const plain = mount([{ ...body, name: "title" }], NoteSchema);
    expect(listItems(plain)).toBe(0);
    expect(plain.textContent).toContain("- one\n- two");
    expect(listItems(mount([body]))).toBe(0);
  });

  it("draws format without a schema", () => {
    const { label, value } = body;
    expect(listItems(mount([{ label, value, format: "markdown" }]))).toBe(2);
  });

  it("changes nothing for facts that are not Markdown", () => {
    const facts: DetailMetadata[] = [
      { label: "Due", value: "**May 4**" },
      { label: "Count", value: 3 },
      { label: "Site", value: "", fullWidth: true },
      { label: "Lead", value: <b>Ana</b> },
    ];
    const before = mount(facts).innerHTML;
    const named = facts.map((fact) => ({ ...fact, name: "title" }));
    // Generated ids differ between two mounts, and nothing else may.
    const clean = (html: string) => html.replace(/_r_\w+_|«\w+»/g, "id");
    expect(clean(mount(named, NoteSchema).innerHTML)).toBe(clean(before));
  });

  it.each(["", "  \n "])("shows a dash for blank text %j", (value) => {
    const container = mount([{ ...body, value }], NoteSchema);
    expect(container.textContent).toContain("Body—");
  });

  it("leaves a value that is not text alone", () => {
    const value = <b data-testid="own">**Ana**</b>;
    mount([{ ...body, value, format: "markdown" }], NoteSchema);
    expect(getTestId("own").textContent).toBe("**Ana**");
  });

  it("never runs HTML or an unsafe link", () => {
    const value =
      '<script>alert(1)</script>\n<img src=x onerror="alert(1)">\n[run](javascript:alert(1)) [ok](https://a.co)';
    const container = mount([{ ...body, value }], NoteSchema);
    expect(container.querySelector("script, img, [onerror]")).toBeNull();
    expect(container.textContent).toContain("<script>alert(1)</script>");
    expect(
      [...container.querySelectorAll("a")].map((a) => a.getAttribute("href")),
    ).toEqual(["https://a.co"]);
  });
});

describe("the markdown setting of UIProvider", () => {
  const value = "[Job](/jobs/12)";
  const prepare = (text: string) => text.replaceAll("(/", "(https://a.co/");

  it("prepares text and opens links in record details", async () => {
    const onLinkPress = vi.fn();
    const { container } = render(
      app(
        <RecordDetailView
          metadata={[{ label: "Body", value, format: "markdown" }]}
        />,
        { markdown: { onLinkPress, prepare } },
      ),
    );
    await wait();
    press(container.querySelector("a"));
    expect(onLinkPress).toHaveBeenCalledExactlyOnceWith("https://a.co/jobs/12");
  });

  it("gives way to props on the view, one by one", () => {
    const shared = vi.fn();
    const own = vi.fn();
    const { container } = render(
      app(
        <>
          <MarkdownView value={value} onLinkPress={own} />
          <MarkdownView value={value} prepare={(text) => text} />
        </>,
        { markdown: { onLinkPress: shared, prepare } },
      ),
    );
    const links = container.querySelectorAll("a");
    expect(links).toHaveLength(2);
    press(links[0]);
    expect(own).toHaveBeenCalledExactlyOnceWith("https://a.co/jobs/12");
    expect(shared).not.toHaveBeenCalled();
    // Its own `prepare` leaves the path, which is a link in the app.
    press(links[1]);
    expect(shared).toHaveBeenCalledExactlyOnceWith("/jobs/12");
  });

  it("cannot make an unsafe address a link", () => {
    const { container } = render(
      app(<MarkdownView value="[run](x)" />, {
        markdown: { prepare: () => "[run](javascript:alert(1))" },
      }),
    );
    expect(container.querySelector("a")).toBeNull();
  });
});
