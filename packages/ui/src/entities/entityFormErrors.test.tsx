// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, StrictMode, useEffect, useState, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { z as z3 } from "zod3";
import type { RecordFormLayout } from "../components/RecordForm";
import { Text } from "../components/Text";
import { createDeferred } from "../testing/deferred";
import { getTestId, queryTestId, wait } from "../testing/queries";
import { press, render, type } from "../testing/render";
import { UIProvider } from "../theme/UIProvider";
import {
  bindEntityUi,
  createEntityUi,
  type EntityFormExtraProps,
  type EntityLike,
  type EntityUiBindings,
} from "./index";

type Viewer = { id: string };
type Item = { id: string; name: string; refId?: string | null };
type Extra = EntityFormExtraProps<Item, Viewer>;
const GENERIC = "Your changes were not saved";
const row = { id: "a", name: "Alpha" };

const schemas4 = {
  row: z.object({ id: z.string(), name: z.string() }),
  create: z.object({ name: z.string().min(1) }),
  update: z.object({ name: z.string().min(1) }),
  list: z.object({}),
};

const makeEntity = (
  overrides: Partial<EntityLike<Viewer, "item", Item>> = {},
  fieldNames = ["name"],
): EntityLike<Viewer, "item", Item> => ({
  ref: "item",
  noun: { singular: "item", plural: "items" },
  path: "/items",
  schemas: schemas4,
  key: { fields: ["id"] },
  heading: (item) => item.name,
  access: {
    audience: ["staff"],
    create: () => true,
    update: () => true,
    remove: () => true,
  },
  ui: {
    fields: {
      name: { label: "Name" },
      refId: { label: "Target", format: { as: "ref", to: "target" } },
    },
    form: { sections: [{ fields: fieldNames }] },
    table: {
      columns: ["name"],
      mobile: { title: "name" },
      search: ["name"],
      sort: { key: "name", direction: "asc" },
    },
    detail: { sections: [{ fields: ["name"] }] },
  },
  ...overrides,
});

const setup = (
  bindings: EntityUiBindings<Viewer, Item, any, any> = {},
  {
    entity = makeEntity(),
    formatError,
  }: {
    entity?: EntityLike<Viewer, "item", Item>;
    formatError?: (error: unknown) => string | undefined;
  } = {},
) => {
  let count = 0;
  const create = vi.fn(async (input: any) => ({
    id: `new-${++count}`,
    ...input,
  }));
  const update = vi.fn(async (id: string, patch: any) => ({ id, ...patch }));
  const remove = vi.fn(async () => {});
  const ui = createEntityUi<Viewer, "item">({
    entities: { item: bindEntityUi(entity, bindings) },
    source: () => ({
      useRow: () => ({ data: row, loading: false }),
      useRows: () => ({ data: [row], loading: false }),
      useCount: () => ({ data: 1, loading: false }),
      mutate: { create, update, remove },
    }),
    useViewer: () => ({ id: "s1" }),
    matchesAudience: () => true,
    router: {
      push: vi.fn(),
      replace: vi.fn(),
      back: vi.fn(),
      canGoBack: () => false,
      useParams: () => ({}),
    } as never,
    formatError,
  });
  return { ui, create, update, remove };
};

const wrap = (node: ReactNode) => (
  <QueryClientProvider client={new QueryClient()}>
    <UIProvider reducedMotion>{node}</UIProvider>
  </QueryClientProvider>
);
const submit = () => act(async () => press(getTestId("form-submit")));
const text = () => document.body.textContent ?? "";
const words = (error: unknown) => `Server said: ${(error as Error).message}`;
const fail = (message: string) => async () => {
  throw new Error(message);
};

/** An `Extra` with one picked file, whose upload fails until told otherwise. */
const makeUpload = () => {
  const upload = { fails: true, calls: vi.fn(), props: {} as Extra };
  const FileExtra = (props: Extra) => {
    upload.props = props;
    const [file, setFile] = useState(false);
    useEffect(() => {
      props.setExtraDirty(file);
      props.registerAfterSave(
        file
          ? async (saved) => {
              upload.calls(saved);
              if (upload.fails) throw new Error("File is too large");
            }
          : null,
      );
    }, [file]);
    return (
      <>
        <Text testID="pick" onPress={() => setFile(true)}>
          Pick
        </Text>
        <Text testID="unpick" onPress={() => setFile(false)}>
          Remove
        </Text>
      </>
    );
  };
  return { upload, FileExtra };
};

describe("formatError in generated UI", () => {
  it.each([
    ["create", { create: fail("no") }, "create"],
    ["update", { update: fail("no") }, "edit"],
    ["afterSave on create", { form: { afterSave: fail("no") } }, "create"],
    ["afterSave on edit", { form: { afterSave: fail("no") } }, "edit"],
  ] as const)("shows words for a failed %s", async (_name, bindings, mode) => {
    const { ui } = setup(bindings, { formatError: words });
    render(
      wrap(
        <ui.Form
          of="item"
          mode={mode}
          row={mode === "edit" ? row : undefined}
        />,
      ),
    );
    type(getTestId("field-name"), "Beta");
    await submit();
    expect(text()).toContain("Server said: no");
    expect(text()).not.toContain(GENERIC);
  });

  it("keeps the general message without it or without an answer", async () => {
    for (const formatError of [undefined, () => undefined, () => " "]) {
      const { ui } = setup({ create: fail("no") }, { formatError });
      const view = render(wrap(<ui.Form of="item" />));
      type(getTestId("field-name"), "Beta");
      await submit();
      expect(text()).toContain(GENERIC);
      view.rerender(wrap(null));
    }
  });

  const findButton = (label: string) =>
    [
      ...document.querySelectorAll<HTMLElement>(
        'button, [role="button"], [role="menuitem"], [role="checkbox"]',
      ),
    ].find(
      (node) =>
        node.textContent?.trim() === label ||
        node.getAttribute("aria-label") === label,
    );

  it.each(["detail", "list"] as const)(
    "shows words for a refused delete in the %s",
    async (place) => {
      const { ui } = setup(
        { remove: fail("It has invoices") },
        { formatError: words },
      );
      render(
        wrap(
          place === "detail" ? (
            <ui.Detail of="item" id="a" hideBreadcrumbs hideHub />
          ) : (
            <ui.List of="item" />
          ),
        ),
      );
      if (place === "list") {
        press(findButton("Select Alpha")!);
        press(findButton("Delete")!);
      } else {
        press(getTestId("detail-more"));
        await wait(20);
        press(getTestId("entity-delete-item"));
      }
      await act(async () => press(getTestId("confirm-action")));
      expect(text()).toContain("Server said: It has invoices");
      expect(text()).not.toContain("Check your connection");
    },
  );
});

describe("setExtraDirty", () => {
  it("is dirty with no field edit, and clean after a save, a switch and a close", async () => {
    const { upload, FileExtra } = makeUpload();
    upload.fails = false;
    const { ui } = setup({ form: { Extra: FileExtra } });
    const onDirtyChange = vi.fn();
    const form = (item: Item) =>
      wrap(
        <ui.Form
          of="item"
          mode="edit"
          row={item}
          onDirtyChange={onDirtyChange}
        />,
      );
    const view = render(form(row));
    expect(onDirtyChange).not.toHaveBeenCalled();
    press(getTestId("pick"));
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
    await submit();
    expect(upload.calls).toHaveBeenCalledTimes(1);
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);

    press(getTestId("unpick"));
    press(getTestId("pick"));
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
    view.rerender(form({ id: "b", name: "Beta" }));
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);

    press(getTestId("pick"));
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
    view.rerender(wrap(null));
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
  });

  it("keeps what Extra reports on mount, and clears it on reset", () => {
    let layout: RecordFormLayout | undefined;
    let reset: (() => void) | undefined;
    const Mounted = (props: Extra) => {
      reset = props.reset;
      useEffect(() => props.setExtraDirty(true), []);
      return null;
    };
    const { ui } = setup({ form: { Extra: Mounted } });
    render(
      wrap(
        <StrictMode>
          <ui.Form
            of="item"
            renderLayout={(given) => {
              layout = given;
              return given.body;
            }}
          />
        </StrictMode>,
      ),
    );
    expect(layout?.isDirty).toBe(true);
    act(() => reset?.());
    expect(layout?.isDirty).toBe(false);
  });
});

describe("afterSavePending", () => {
  const start = (mode: "create" | "edit") => {
    const { upload, FileExtra } = makeUpload();
    const parts = setup({ form: { Extra: FileExtra } });
    const seen: RecordFormLayout[] = [];
    const form = (item: Item) =>
      wrap(
        <parts.ui.Form
          of="item"
          mode={mode}
          row={mode === "edit" ? item : undefined}
          fixed={mode === "create" ? { parentId: item.id } : undefined}
          renderLayout={(given) => {
            seen.push(given);
            return (
              <>
                {given.body}
                {given.footer}
              </>
            );
          }}
        />,
      );
    const view = render(form(row));
    return { ...parts, upload, seen, view, form };
  };
  const expectPending = (
    { upload, seen }: ReturnType<typeof start>,
    saved: unknown,
  ) => {
    expect(upload.props.afterSavePending).toBe(saved !== undefined);
    expect(upload.props.savedRow).toEqual(saved);
    expect(seen.at(-1)?.afterSavePending).toBe(saved !== undefined);
  };

  it("lasts through edits and a removed file, and never creates twice", async () => {
    const view = start("create");
    type(getTestId("field-name"), "Beta");
    press(getTestId("pick"));
    expectPending(view, undefined);
    await submit();
    const saved = { id: "new-1", name: "Beta", parentId: "a" };
    expectPending(view, saved);

    await submit();
    expectPending(view, saved);
    expect(view.upload.calls).toHaveBeenCalledTimes(2);
    type(getTestId("field-name"), "Gamma");
    press(getTestId("unpick"));
    expectPending(view, saved);

    await submit();
    expectPending(view, undefined);
    expect(view.create).toHaveBeenCalledTimes(1);
    expect(view.update).toHaveBeenCalledExactlyOnceWith("new-1", {
      name: "Gamma",
      parentId: "a",
    });
    expect(view.upload.calls).toHaveBeenCalledTimes(2);
  });

  it("retries an edit without the same update again", async () => {
    const view = start("edit");
    press(getTestId("pick"));
    await submit();
    expectPending(view, row);
    view.upload.fails = false;
    await submit();
    expectPending(view, undefined);
    expect(view.update).toHaveBeenCalledTimes(1);
    expect(view.upload.calls).toHaveBeenCalledTimes(2);
  });

  it("skips steps that passed when an edited form is saved again", async () => {
    const { upload, FileExtra } = makeUpload();
    const afterSave = vi.fn();
    const { ui, create, update } = setup({
      form: { Extra: FileExtra, afterSave },
    });
    render(wrap(<ui.Form of="item" />));
    type(getTestId("field-name"), "Beta");
    press(getTestId("pick"));
    await submit();
    expect(upload.props.afterSavePending).toBe(true);
    type(getTestId("field-name"), "Gamma");
    upload.fails = false;
    await submit();
    expect(upload.props.afterSavePending).toBe(false);
    expect(create).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(1);
    expect(afterSave).toHaveBeenCalledTimes(1);
    expect(upload.calls.mock.calls).toEqual([
      [{ id: "new-1", name: "Beta" }],
      [{ id: "new-1", name: "Gamma" }],
    ]);
  });

  it("can retry an edit that is no longer dirty", async () => {
    const view = start("edit");
    press(getTestId("pick"));
    await submit();
    press(getTestId("unpick"));
    expect(view.seen.at(-1)).toMatchObject({
      isDirty: false,
      afterSavePending: true,
    });
    await submit();
    expectPending(view, undefined);
    expect(view.update).toHaveBeenCalledTimes(1);
  });

  it("stays false when create itself fails, and while afterSave still runs", async () => {
    let finish = () => {};
    const { upload, FileExtra } = makeUpload();
    const create = vi
      .fn(async (input: any) => ({ id: "n", ...input }))
      .mockRejectedValueOnce(new Error("offline"));
    const { ui } = setup({
      create,
      form: {
        Extra: FileExtra,
        afterSave: () => new Promise<void>((resolve) => (finish = resolve)),
      },
    });
    render(wrap(<ui.Form of="item" />));
    type(getTestId("field-name"), "Beta");
    await submit();
    expect(upload.props.afterSavePending).toBe(false);
    await submit();
    expect(create).toHaveBeenCalledTimes(2);
    expect(upload.props.afterSavePending).toBe(false);
    await act(async () => finish());
    expect(upload.props.afterSavePending).toBe(false);
  });

  it.each(["create", "edit"] as const)(
    "clears on a record switch, a reset and a close in %s mode",
    async (mode) => {
      const view = start(mode);
      const save = mode === "create" ? view.create : view.update;
      const failOnce = async () => {
        type(getTestId("field-name"), "Beta");
        press(getTestId("pick"));
        await submit();
        expect(view.upload.props.afterSavePending).toBe(true);
      };
      await failOnce();
      view.view.rerender(view.form({ id: "b", name: "Bravo" }));
      expectPending(view, undefined);
      await failOnce();
      expect(save).toHaveBeenCalledTimes(2);

      act(() => view.upload.props.reset?.());
      expectPending(view, undefined);
      expect(view.seen.at(-1)?.isDirty).toBe(false);
      await failOnce();
      expect(save).toHaveBeenCalledTimes(3);

      view.view.rerender(wrap(null));
      expect(queryTestId("form-submit")).toBeNull();
      view.view.rerender(view.form(row));
      expectPending(view, undefined);
    },
  );

  it("does not carry a save that was still running into a reset form", async () => {
    let finish: (item: Item) => void = () => {};
    const create = vi.fn(
      () => new Promise<Item>((resolve) => (finish = resolve)),
    );
    const { upload, FileExtra } = makeUpload();
    const { ui } = setup({ create, form: { Extra: FileExtra } });
    render(wrap(<ui.Form of="item" />));
    type(getTestId("field-name"), "Beta");
    press(getTestId("pick"));
    await submit();
    act(() => upload.props.reset?.());
    await act(async () => finish({ id: "old", name: "Beta" }));
    expect(upload.calls).toHaveBeenCalledTimes(1);
    expect(upload.props.afterSavePending).toBe(false);
    type(getTestId("field-name"), "Next");
    await submit();
    expect(create).toHaveBeenCalledTimes(2);
    await act(async () => finish({ id: "next", name: "Next" }));
  });
});

describe("a save that is still running", () => {
  const start = (step: "save" | "afterSave") => {
    const pending = createDeferred();
    const { upload, FileExtra } = makeUpload();
    const onSaved = vi.fn();
    const onDirtyChange = vi.fn();
    const wait = (at: string) => (at === step ? pending.promise : undefined);
    const { ui } = setup({
      update: async (id, patch: any) => {
        await wait("save");
        return { id, ...patch };
      },
      form: { Extra: FileExtra, afterSave: () => wait("afterSave") },
    });
    const form = (item: Item) =>
      wrap(
        <ui.Form
          of="item"
          mode="edit"
          row={item}
          onSaved={onSaved}
          onDirtyChange={onDirtyChange}
        />,
      );
    const view = render(form(row));
    type(getTestId("field-name"), "Beta");
    return { pending, upload, onSaved, onDirtyChange, view, form };
  };
  const nameInput = () => getTestId("field-name") as HTMLInputElement;

  it.each(["save", "afterSave"] as const)(
    "does not touch a form that was reset during %s",
    async (step) => {
      for (const ending of ["resolve", "reject"] as const) {
        const { pending, upload, onSaved, onDirtyChange, view } = start(step);
        await submit();
        expect(nameInput().readOnly).toBe(true);
        act(() => upload.props.reset?.());
        expect(nameInput().readOnly).toBe(false);
        expect(onDirtyChange.mock.calls).toEqual([[true], [false]]);
        if (ending === "resolve") await pending.resolve();
        else await pending.reject("offline");
        expect(onSaved).not.toHaveBeenCalled();
        expect(text()).not.toContain(GENERIC);
        expect(nameInput().value).toBe("Alpha");
        expect(nameInput().readOnly).toBe(false);
        expect(onDirtyChange.mock.calls).toEqual([[true], [false]]);
        expect(upload.props.afterSavePending).toBe(false);
        view.rerender(wrap(null));
      }
    },
  );

  it.each(["save", "afterSave"] as const)(
    "does not report the old record after a switch during %s",
    async (step) => {
      const { pending, onSaved, view, form } = start(step);
      await submit();
      view.rerender(form({ id: "b", name: "Bravo" }));
      await pending.resolve();
      expect(onSaved).not.toHaveBeenCalled();
      expect(nameInput().value).toBe("Bravo");
      await submit();
      expect(onSaved).toHaveBeenCalledExactlyOnceWith({
        id: "b",
        name: "Bravo",
      });
    },
  );
});

describe("blank references", () => {
  const versions = [
    [
      "Zod 4",
      z.object({ name: z.string(), refId: z.string().min(1).nullable() }),
      z.object({ name: z.string(), refId: z.string().min(1) }),
    ],
    [
      "Zod 3",
      z3.object({ name: z3.string(), refId: z3.string().min(1).nullable() }),
      z3.object({ name: z3.string(), refId: z3.string().min(1) }),
    ],
  ] as const;
  it.each(versions)(
    "save as null only where %s allows it",
    async (_n, nullable, required) => {
      for (const mode of ["create", "edit"] as const)
        for (const schema of [nullable, required]) {
          const entity = makeEntity(
            { schemas: { ...schemas4, create: schema, update: schema } },
            ["name", "refId"],
          );
          const { ui, create, update } = setup({}, { entity });
          const view = render(
            wrap(
              <ui.Form
                of="item"
                mode={mode}
                row={mode === "edit" ? { ...row, refId: "t1" } : undefined}
              />,
            ),
          );
          type(getTestId("field-name"), "Beta");
          if (mode === "edit") type(getTestId("field-refId"), "");
          await submit();
          const calls =
            mode === "create" ? create.mock.calls : update.mock.calls;
          expect(calls.map((args) => args.at(-1))).toEqual(
            schema === nullable ? [{ name: "Beta", refId: null }] : [],
          );
          if (schema === required) expect(text()).toContain("Enter target");
          view.rerender(wrap(null));
        }
    },
  );

  const shapes = {
    nullable: [z.string().min(1).nullable(), z3.string().min(1).nullable()],
    required: [z.string().min(1), z3.string().min(1)],
    optional: [z.string().min(1).optional(), z3.string().min(1).optional()],
  } as const;
  const create4 = (refId: z.ZodType) => z.object({ name: z.string(), refId });
  const create3 = (refId: z3.ZodTypeAny) =>
    z3.object({ name: z3.string(), refId });
  it.each(["editor", "custom widget"])(
    "creates with an untouched reference behind a %s",
    async (kind) => {
      for (const [rule, [in4, in3]] of Object.entries(shapes))
        for (const schema of [create4(in4), create3(in3)]) {
          const entity = makeEntity(
            { schemas: { ...schemas4, create: schema } },
            ["name", "refId"],
          );
          const given = {
            ...entity,
            ui: {
              ...entity.ui,
              fields: {
                ...entity.ui.fields,
                refId: {
                  ...entity.ui.fields["refId"]!,
                  ...(kind === "custom widget" && {
                    widget: "custom" as const,
                  }),
                },
              },
            },
          };
          const Editor = () => <Text testID="editor">Pick a target</Text>;
          const { ui, create } = setup(
            kind === "editor" ? { fields: { refId: { editor: Editor } } } : {},
            { entity: given },
          );
          const view = render(wrap(<ui.Form of="item" />));
          expect(queryTestId("editor") !== null).toBe(kind === "editor");
          type(getTestId("field-name"), "Beta");
          await submit();
          const saved = create.mock.calls.map(([input]) => input.refId);
          expect(saved, rule).toEqual(
            { nullable: [null], required: [], optional: [undefined] }[rule],
          );
          view.rerender(wrap(null));
        }
    },
  );
});
