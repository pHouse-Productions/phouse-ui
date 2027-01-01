// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Download from "lucide-react-native/icons/download";
import {
  act,
  useEffect,
  useState,
  type ComponentType,
  type FC,
  type ReactNode,
} from "react";
import { View } from "react-native";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { Input } from "../components/Input";
import type { RecordFormFieldRenderProps } from "../components/recordFormModel";
import { Text } from "../components/Text";
import { UIProvider } from "../theme/UIProvider";
import { getTestId, queryTestId, wait } from "../testing/queries";
import { press, render, type } from "../testing/render";
import {
  bindEntityUi,
  createEntityUi,
  type EntityFieldCellProps,
  type EntityFormExtraProps,
  type EntityFormFooterProps,
  type EntityLike,
  type EntitySource,
  type EntitySummaryProps,
  type EntityViewProps,
  type NodeLike,
  type SourceState,
} from "./index";

type Viewer = { id: string; role: "staff" | "client" };
const matchesAudience = (
  viewer: Viewer | undefined,
  audience: readonly string[],
) => Boolean(viewer && audience.includes(viewer.role));

const wrap = (node: ReactNode, queryClient = new QueryClient()) => (
  <QueryClientProvider client={queryClient}>
    <UIProvider reducedMotion>{node}</UIProvider>
  </QueryClientProvider>
);

const settleQueries = async (queryClient: QueryClient) => {
  for (let i = 0; i < 15; i++) {
    await wait(10);
    if (queryClient.isFetching() === 0) return;
  }
};

const makeRouter = () => ({
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  canGoBack: () => false,
  useParams: () => ({}),
});

const ItemRowSchema = z.object({
  id: z.string(),
  parentId: z.string(),
  name: z.string(),
  secret: z.string().optional(),
  status: z.enum(["open", "closed"]).optional(),
  refId: z.string().optional(),
});
type ItemRow = z.output<typeof ItemRowSchema>;
const ItemCreateSchema = z.object({
  parentId: z.string().min(1),
  name: z.string().min(1),
  secret: z.string().optional(),
  status: z.enum(["open", "closed"]).optional(),
  refId: z.string().optional(),
});
const ItemUpdateSchema = ItemCreateSchema.partial();
const ItemListSchema = z.object({ parentId: z.string().optional() });

const makeItemEntity = (
  overrides?: Partial<EntityLike<Viewer, "item", ItemRow>>,
): EntityLike<Viewer, "item", ItemRow> => ({
  ref: "item",
  noun: { singular: "item", plural: "items" },
  path: "/items",
  schemas: {
    row: ItemRowSchema,
    create: ItemCreateSchema,
    update: ItemUpdateSchema,
    list: ItemListSchema,
  },
  key: { fields: ["id"] },
  heading: (row) => row.name,
  access: {
    audience: ["staff"],
    create: (v) => v.role === "staff",
    update: (v) => v.role === "staff",
    remove: (v) => v.role === "staff",
  },
  ui: {
    fields: {
      parentId: { label: "Parent" },
      name: { label: "Name" },
      secret: {
        label: "Secret",
        visible: (v) => v.role === "staff",
      },
      status: {
        label: "Status",
        format: {
          as: "enum",
          labels: { open: "Open", closed: "Closed" },
        },
        visible: (v) => v.role === "staff",
      },
      refId: {
        label: "Target",
        format: { as: "ref", to: "target", empty: "None" },
      },
    },
    form: {
      sections: [{ fields: ["name", "secret"] }],
    },
    table: {
      columns: ["name", "refId"],
      mobile: { title: "name" },
      search: ["name", "secret"],
      sort: { key: "name", direction: "asc" },
    },
    detail: {
      subtitle: "secret",
      badge: "status",
      sections: [{ fields: ["name", "secret"] }],
    },
  },
  ...overrides,
});

// ---------------------------------------------------------------------------
// MUST-FIX 1–4: Wrong-record writes, stale list state, and afterSave retry
// ---------------------------------------------------------------------------

describe("R1 MUST-FIX 1-4: keying and afterSave retry correctness", () => {
  it("resets Form draft when switching row={A} -> row={B} and closes Detail dialogs on id switch", async () => {
    const rowA: ItemRow = {
      id: "a",
      parentId: "p1",
      name: "Alpha",
      secret: "zebra",
    };
    const rowB: ItemRow = {
      id: "b",
      parentId: "p1",
      name: "Beta",
      secret: "yak",
    };
    const rows = new Map<string, ItemRow>([
      ["a", rowA],
      ["b", rowB],
    ]);
    const update = vi.fn(
      async (id: string, patch: Record<string, unknown>) => ({
        ...rows.get(id)!,
        ...patch,
        id,
      }),
    );
    const remove = vi.fn(async () => undefined);

    const source: EntitySource<ItemRow, any, any> = {
      useRow: (id) => ({
        data: id ? (rows.get(id) ?? null) : null,
        loading: false,
      }),
      useRows: () => ({ data: [...rows.values()], loading: false }),
      useCount: () => ({ data: rows.size, loading: false }),
      mutate: { create: vi.fn(), update, remove },
    };

    const ui = createEntityUi<Viewer, "item">({
      entities: { item: makeItemEntity() },
      source: () => source,
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });

    // 1) Form: switching row A -> row B MUST NOT save A's values onto B.
    const formView = render(wrap(<ui.Form of="item" mode="edit" row={rowA} />));
    expect((getTestId("field-name") as HTMLInputElement).value).toBe("Alpha");
    formView.rerender(wrap(<ui.Form of="item" mode="edit" row={rowB} />));
    expect((getTestId("field-name") as HTMLInputElement).value).toBe("Beta");
    await act(async () => press(getTestId("form-submit")));
    expect(update).toHaveBeenCalledExactlyOnceWith("b", {
      name: "Beta",
      secret: "yak",
    });

    // 2) Detail: switching id="a" -> id="b" while Edit dialog is open MUST close it.
    const detailView = render(
      wrap(<ui.Detail of="item" id="a" hideBreadcrumbs hideHub />),
    );
    press(getTestId("entity-edit-item"));
    expect(document.body.textContent).toContain("Edit item");
    detailView.rerender(
      wrap(<ui.Detail of="item" id="b" hideBreadcrumbs hideHub />),
    );
    expect(document.body.textContent).not.toContain("Edit item");
    expect(document.body.textContent).toContain("Beta");
  });

  it("resets List search state when parent query or entity `of` changes", () => {
    const itemSource: EntitySource<ItemRow, any, any> = {
      useRow: () => ({ data: null, loading: false }),
      useRows: (q) => ({
        data:
          q?.["parentId"] === "p2"
            ? [{ id: "2", parentId: "p2", name: "Item Two" }]
            : [{ id: "1", parentId: "p1", name: "Item One" }],
        loading: false,
      }),
      useCount: () => ({ data: 1, loading: false }),
      mutate: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
    };

    const otherEntity: EntityLike<Viewer, "other", ItemRow> = {
      ...makeItemEntity(),
      ref: "other",
      noun: { singular: "other", plural: "others" },
      path: "/others",
    };

    const ui = createEntityUi<Viewer, "item" | "other">({
      entities: { item: makeItemEntity(), other: otherEntity },
      source: () => itemSource,
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });

    const view = render(wrap(<ui.List of="item" query={{ parentId: "p1" }} />));
    const input1 = document.querySelector<HTMLInputElement>(
      'input[placeholder="Search items"]',
    )!;
    type(input1, "One");
    expect(input1.value).toBe("One");

    // Switching parent query p1 -> p2 clears search text cleanly!
    view.rerender(wrap(<ui.List of="item" query={{ parentId: "p2" }} />));
    const input2 = document.querySelector<HTMLInputElement>(
      'input[placeholder="Search items"]',
    )!;
    expect(input2.value).toBe("");
    expect(document.body.textContent).toContain("Item Two");

    // Switching entity `of` clears search text cleanly too!
    type(input2, "Two");
    view.rerender(wrap(<ui.List of="other" />));
    const input3 = document.querySelector<HTMLInputElement>(
      'input[placeholder="Search others"]',
    )!;
    expect(input3.value).toBe("");
  });

  it("resets afterSave guard when fixed parent changes and syncs edits via update on retry (or locks fields when update is absent)", async () => {
    let attempts = 0;
    const afterSave = vi.fn(async (row: ItemRow) => {
      attempts += 1;
      if (attempts === 1 || attempts === 3) {
        throw new Error("Transient upload error");
      }
      return row;
    });
    let seq = 0;
    const create = vi.fn(
      async (input: Record<string, unknown>): Promise<ItemRow> => {
        seq += 1;
        return {
          id: `created-${seq}`,
          parentId: String(input["parentId"] ?? ""),
          name: String(input["name"] ?? ""),
        };
      },
    );
    const update = vi.fn(
      async (id: string, patch: Record<string, unknown>): Promise<ItemRow> => ({
        id,
        parentId: String(patch["parentId"] ?? ""),
        name: String(patch["name"] ?? ""),
      }),
    );
    const onSaved = vi.fn();

    const source: EntitySource<ItemRow, any, any> = {
      useRow: () => ({ data: null, loading: false }),
      useRows: () => ({ data: [], loading: false }),
      useCount: () => ({ data: 0, loading: false }),
      mutate: { create, update, remove: vi.fn() },
    };

    const bound = bindEntityUi(makeItemEntity(), {
      form: {
        afterSave: async (row) => {
          await afterSave(row);
        },
      },
    });

    const ui = createEntityUi<Viewer, "item">({
      entities: { item: bound },
      source: () => source,
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });

    // 1) Create under p1, fail afterSave, edit name "One" -> "Two", retry -> update() called, NOT create()!
    const view = render(
      wrap(
        <ui.Form
          of="item"
          mode="create"
          fixed={{ parentId: "p1" }}
          onSaved={onSaved}
        />,
      ),
    );
    type(getTestId("field-name"), "One");
    await act(async () => press(getTestId("form-submit")));
    expect(create).toHaveBeenCalledTimes(1);
    expect(onSaved).not.toHaveBeenCalled();

    type(getTestId("field-name"), "Two");
    await act(async () => press(getTestId("form-submit")));
    expect(create).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledExactlyOnceWith(
      "created-1",
      expect.objectContaining({ name: "Two", parentId: "p1" }),
    );
    expect(onSaved).toHaveBeenCalledWith(
      expect.objectContaining({ id: "created-1", name: "Two" }),
    );

    // 2) Create under p1, fail afterSave, switch fixed parent to p2 -> guard resets and calls create for p2!
    view.rerender(
      wrap(
        <ui.Form
          of="item"
          mode="create"
          fixed={{ parentId: "p1" }}
          initialValues={{ name: "First" }}
          onSaved={onSaved}
        />,
      ),
    );
    await act(async () => press(getTestId("form-submit")));
    expect(create).toHaveBeenCalledTimes(2); // attempt 3 fails afterSave

    view.rerender(
      wrap(
        <ui.Form
          of="item"
          mode="create"
          fixed={{ parentId: "p2" }}
          initialValues={{ name: "ForP2" }}
          onSaved={onSaved}
        />,
      ),
    );
    await act(async () => press(getTestId("form-submit")));
    expect(create).toHaveBeenCalledTimes(3);
    expect(create).toHaveBeenLastCalledWith(
      expect.objectContaining({ parentId: "p2", name: "ForP2" }),
    );

    // 3) When source has NO update method, fields lock read-only after failed afterSave until retry succeeds.
    let noUpdateAttempts = 0;
    const noUpdateCreate = vi.fn(async (input: Record<string, unknown>) => ({
      id: "no-upd-1",
      parentId: String(input["parentId"] ?? ""),
      name: String(input["name"] ?? ""),
    }));
    const noUpdateSource = {
      useRow: () => ({ data: null, loading: false }),
      useRows: () => ({ data: [], loading: false }),
      useCount: () => ({ data: 0, loading: false }),
      mutate: { create: noUpdateCreate, update: undefined, remove: vi.fn() },
    } as unknown as EntitySource<ItemRow, any, any>;

    const noUpdateUi = createEntityUi<Viewer, "item">({
      entities: {
        item: bindEntityUi(makeItemEntity(), {
          form: {
            afterSave: async () => {
              noUpdateAttempts += 1;
              if (noUpdateAttempts === 1) throw new Error("Upload failed");
            },
          },
        }),
      },
      source: () => noUpdateSource,
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });

    const lockedView = render(
      wrap(
        <noUpdateUi.Form of="item" mode="create" fixed={{ parentId: "p1" }} />,
      ),
    );
    const nameInputs = lockedView.container.querySelectorAll<HTMLInputElement>(
      '[data-testid="field-name"]',
    );
    const submitBtns = lockedView.container.querySelectorAll(
      '[data-testid="form-submit"]',
    );
    type(nameInputs[0], "LockedName");
    await act(async () => press(submitBtns[0]));
    expect(noUpdateCreate).toHaveBeenCalledTimes(1);
    // Field is locked read-only while pending retry!
    expect(nameInputs[0]?.hasAttribute("readonly")).toBe(true);

    // Retry succeeds without duplicate create!
    await act(async () => press(submitBtns[0]));
    expect(noUpdateCreate).toHaveBeenCalledTimes(1);

    // 4) form.reset() inside the same mounted Form clears the saved-ID guard so the next submit calls create() fresh!
    let resetCalls = 0;
    const resetCreate = vi.fn(async (input: Record<string, unknown>) => ({
      id: `reset-${++resetCalls}`,
      parentId: String(input["parentId"] ?? ""),
      name: String(input["name"] ?? ""),
    }));
    let failResetAfterSave = true;
    const ResetTriggerExtra = ({ reset }: { reset?: () => void }) => (
      <Text testID="extra-reset-btn" onPress={() => reset?.()}>
        Reset form
      </Text>
    );
    const resetUi = createEntityUi<Viewer, "item">({
      entities: {
        item: bindEntityUi(makeItemEntity(), {
          form: {
            Extra: ResetTriggerExtra,
            afterSave: async () => {
              if (failResetAfterSave) throw new Error("Upload failed");
            },
          },
        }),
      },
      source: () => ({
        useRow: () => ({ data: null, loading: false }),
        useRows: () => ({ data: [], loading: false }),
        useCount: () => ({ data: 0, loading: false }),
        mutate: { create: resetCreate, update: vi.fn(), remove: vi.fn() },
      }),
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });
    const resetView = render(
      wrap(<resetUi.Form of="item" mode="create" fixed={{ parentId: "p1" }} />),
    );
    const resetName = resetView.container.querySelector<HTMLInputElement>(
      '[data-testid="field-name"]',
    )!;
    const resetSubmit = resetView.container.querySelector(
      '[data-testid="form-submit"]',
    )!;
    type(resetName, "Attempt1");
    await act(async () => press(resetSubmit));
    expect(resetCreate).toHaveBeenCalledTimes(1);

    // Calling form.reset() resets the guard!
    press(getTestId("extra-reset-btn"));
    failResetAfterSave = false;
    type(resetName, "FreshAfterReset");
    await act(async () => press(resetSubmit));
    expect(resetCreate).toHaveBeenCalledTimes(2);
  });
});

// ---------------------------------------------------------------------------
// MUST-FIX 5–10: Permissions, privacy, reference pickers, counts, scope precedence
// ---------------------------------------------------------------------------

describe("R1 MUST-FIX 5-10: permissions, privacy, and locked parent scope", () => {
  it("gates audience BEFORE querying rows in List/Detail and enforces Form create/update access", () => {
    const useRowsSpy = vi.fn(() => ({ data: [], loading: false }));
    const useRowSpy = vi.fn(() => ({ data: null, loading: false }));
    const createSpy = vi.fn();
    const updateSpy = vi.fn();
    const source: EntitySource<ItemRow, any, any> = {
      useRow: useRowSpy,
      useRows: useRowsSpy,
      useCount: () => ({ data: 0, loading: false }),
      mutate: { create: createSpy, update: updateSpy, remove: vi.fn() },
    };

    const ui = createEntityUi<Viewer, "item">({
      entities: { item: makeItemEntity() },
      source: () => source,
      useViewer: () => ({ id: "c1", role: "client" }),
      matchesAudience,
      router: makeRouter(),
    });

    render(
      wrap(
        <View>
          <ui.List of="item" />
          <ui.Detail of="item" id="a" hideBreadcrumbs hideHub />
          <ui.Form of="item" mode="create" />
          <ui.Form
            of="item"
            mode="edit"
            row={{ id: "a", parentId: "p1", name: "Alpha" }}
          />
        </View>,
      ),
    );

    // Zero row queries executed for out-of-audience viewer!
    expect(useRowsSpy).not.toHaveBeenCalled();
    expect(useRowSpy).not.toHaveBeenCalled();
    // Form denied for client (no submit button rendered).
    expect(queryTestId("form-submit")).toBeNull();
    expect(getTestId("entity-form-denied-item")).toBeTruthy();
    expect(createSpy).not.toHaveBeenCalled();
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it("gates reference pickers by target audience and filters target rows through access.read", async () => {
    const targetRowsSpy = vi.fn((): SourceState<readonly ItemRow[]> => ({
      data: [
        { id: "t-public", parentId: "p1", name: "Public Target" },
        { id: "t-secret", parentId: "p1", name: "Secret Target" },
      ],
      loading: false,
    }));

    const targetEntity: EntityLike<Viewer, "target", ItemRow> = {
      ...makeItemEntity(),
      ref: "target",
      path: "/targets",
      access: {
        audience: ["staff", "client"],
        read: (v, row) => v.role === "staff" || row.id !== "t-secret",
        create: () => true,
        update: () => true,
        remove: () => true,
      },
    };
    const staffOnlyTarget: EntityLike<Viewer, "staffTarget", ItemRow> = {
      ...makeItemEntity(),
      ref: "staffTarget",
      path: "/staff-targets",
      access: {
        audience: ["staff"],
        create: () => false,
        update: () => false,
        remove: () => false,
      },
    };
    const staffTargetRowsSpy = vi.fn(() => ({
      data: [{ id: "st-1", parentId: "p1", name: "Staff Only Heading" }],
      loading: false,
    }));

    const hostEntity: EntityLike<Viewer, "item", ItemRow> = {
      ...makeItemEntity(),
      access: {
        audience: ["staff", "client"],
        create: () => true,
        update: () => true,
        remove: () => true,
      },
      ui: {
        ...makeItemEntity().ui,
        fields: {
          ...makeItemEntity().ui.fields,
          refId: {
            label: "Target",
            format: { as: "ref", to: "target" },
          },
          parentId: {
            label: "Staff target",
            format: { as: "ref", to: "staffTarget" },
          },
        },
        form: { sections: [{ fields: ["refId", "parentId"] }] },
      },
    };

    const ui = createEntityUi<Viewer, "item" | "target" | "staffTarget">({
      entities: {
        item: hostEntity,
        target: targetEntity,
        staffTarget: staffOnlyTarget,
      },
      source: (ref) => ({
        useRow: () => ({ data: null, loading: false }),
        useRows:
          ref === "staffTarget"
            ? staffTargetRowsSpy
            : ref === "target"
              ? targetRowsSpy
              : () => ({ data: [], loading: false }),
        useCount: () => ({ data: 0, loading: false }),
        mutate: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
      }),
      useViewer: () => ({ id: "c1", role: "client" }),
      matchesAudience,
      router: makeRouter(),
    });

    render(wrap(<ui.Form of="item" mode="create" />));
    // Out-of-audience staffTarget MUST NOT be queried at all!
    expect(staffTargetRowsSpy).not.toHaveBeenCalled();
    // Open the target picker and confirm unreadable "Secret Target" never appears.
    press(getTestId("field-refId"));
    await wait(20);
    expect(document.body.textContent).toContain("Public Target");
    expect(document.body.textContent).not.toContain("Secret Target");
  });

  it("hides invisible fields from Detail subtitle/badge and List search, gates <rel>.count & Hub counts, deduplicates count rels, enforces scoped.criteria last, and honors scoped canCreate", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const useRowsQueries: unknown[] = [];
    const columnCountsSpy = vi.fn(() => ({
      secretChildren: new Map([["1", 9]]),
      publicChildren: new Map([["1", 3]]),
    }));
    const hubCountQuerySpy = vi.fn((ref: string) => ({
      queryKey: ["count", ref],
      queryFn: async () => 5,
    }));

    const parentRow: ItemRow = {
      id: "1",
      parentId: "p1",
      name: "Visible Record",
      secret: "classified-needle",
      status: "closed",
    };

    const parentEntity: EntityLike<Viewer, "item", ItemRow> = {
      ...makeItemEntity(),
      access: {
        audience: ["staff", "client"],
        read: () => true,
        create: () => true,
        update: () => false,
        remove: () => false,
      },
      relationships: [
        {
          key: "secretChildren",
          title: "Secret Children",
          to: "secretChild",
          foreignKey: "itemId",
          onDelete: "cascade",
          filter: "itemIds",
        },
        {
          key: "hiddenRel",
          title: "Hidden Rel",
          to: "publicChild",
          foreignKey: "itemId",
          onDelete: "cascade",
          filter: "itemIds",
          visible: (v) => v.role === "staff",
        },
        {
          key: "publicChildren",
          title: "Public Children",
          to: "publicChild",
          foreignKey: "itemId",
          onDelete: "cascade",
          filter: "itemIds",
        },
      ],
      ui: {
        ...makeItemEntity().ui,
        table: {
          columns: [
            "name",
            "secretChildren.count",
            "hiddenRel.count",
            "publicChildren.count",
          ],
          hidden: ["publicChildren.count"],
          mobile: { title: "name" },
          search: ["name", "secret"],
          sort: { key: "name", direction: "asc" },
        },
      },
    };

    const secretChildEntity: EntityLike<Viewer, "secretChild", ItemRow> = {
      ...makeItemEntity(),
      ref: "secretChild",
      path: "/secret-children",
      access: {
        audience: ["staff"],
        create: () => false,
        update: () => false,
        remove: () => false,
      },
    };
    const publicChildEntity: EntityLike<Viewer, "publicChild", ItemRow> = {
      ...makeItemEntity(),
      ref: "publicChild",
      path: "/public-children",
      access: {
        audience: ["staff", "client"],
        create: () => false,
        update: () => false,
        remove: () => false,
      },
    };

    const ui = createEntityUi<Viewer, "item" | "secretChild" | "publicChild">({
      entities: {
        item: parentEntity,
        secretChild: secretChildEntity,
        publicChild: publicChildEntity,
      },
      source: () => ({
        useRow: () => ({ data: parentRow, loading: false }),
        useRows: (q) => {
          useRowsQueries.push(q);
          return { data: [parentRow], loading: false };
        },
        useCount: () => ({ data: 1, loading: false }),
        mutate: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
      }),
      useColumnCounts: columnCountsSpy,
      countQuery: (ref) => hubCountQuerySpy(ref),
      useViewer: () => ({ id: "c1", role: "client" }),
      matchesAudience,
      router: makeRouter(),
    });

    // 1) Detail: hidden subtitle (`secret`) and hidden badge (`status`) MUST NOT render for client!
    // Also Detail `access.remove: false` MUST NOT show Delete!
    // Also Hub MUST NOT trigger countQuery for out-of-audience `secretChild`!
    const detailView = render(
      wrap(<ui.Detail of="item" id="1" hideBreadcrumbs />, queryClient),
    );
    await settleQueries(queryClient);
    expect(detailView.container.textContent).not.toContain("classified-needle");
    expect(detailView.container.textContent).not.toContain("Closed");
    expect(queryTestId("entity-delete-item")).toBeNull();
    expect(hubCountQuerySpy).toHaveBeenCalledWith("publicChild");
    expect(hubCountQuerySpy).not.toHaveBeenCalledWith("secretChild");

    // 2) List:
    // - `scoped.criteria` MUST win over `query`
    // - `scoped.canCreate: false` MUST hide Create button even when `access.create` is true
    // - `useColumnCounts` receives ONLY deduplicated `publicChildren` (NOT `secretChildren` or `hiddenRel`)
    // - Searching for hidden `classified-needle` returns ZERO matches!
    const listView = render(
      wrap(
        <ui.List
          of="item"
          query={{ parentId: "attacker-override" }}
          scoped={{
            parent: { id: "p1" },
            rel: "items",
            title: "Scoped Items",
            where: { parentId: "p1" },
            criteria: { parentId: "p1" },
            fixed: { parentId: "p1" },
            canCreate: false,
            via: "p.1.items",
            breadcrumbs: [],
            back: { label: "Back", onPress: vi.fn() },
          }}
        />,
        queryClient,
      ),
    );

    expect(useRowsQueries.at(-1)).toEqual({ parentId: "p1" });
    expect(queryTestId("entity-create-item")).toBeNull();
    expect(columnCountsSpy).toHaveBeenCalled();
    const lastCallArg = (
      columnCountsSpy.mock.calls.at(-1) as unknown as [
        { relationships: readonly { key: string }[] },
      ]
    )[0];
    expect(lastCallArg.relationships.map((r) => r.key)).toEqual([
      "publicChildren",
    ]);

    const searchInput = listView.container.querySelector<HTMLInputElement>(
      'input[placeholder="Search items"]',
    )!;
    type(searchInput, "classified-needle");
    expect(listView.container.textContent).not.toContain("Visible Record");
  });
});

// ---------------------------------------------------------------------------
// MUST-FIX 11–13 & NIT 2: Create form fixed keys, cleared defaults, locked fixed fields, .transform()
// ---------------------------------------------------------------------------

describe("R1 MUST-FIX 11-13 & NIT 2: create form rules", () => {
  it("validates omitted required fixed parent keys, does not resurrect cleared defaults, locks visible fixed fields, and supports .transform() form schemas", async () => {
    const createSpy = vi.fn(async (input: Record<string, unknown>) => ({
      id: "new-1",
      ...input,
    }));

    // Omitted form.schema (falls back to ItemCreateSchema requiring `parentId`),
    // `parentId` is omitted from `sections`, `secret` has a default that the user clears!
    const entityOmittedParent: EntityLike<Viewer, "item", ItemRow> = {
      ...makeItemEntity(),
      ui: {
        ...makeItemEntity().ui,
        form: {
          // Intentionally NO `schema` -> uses `schemas.create` requiring `parentId`!
          defaults: () => ({ secret: "default-note" }),
          sections: [{ fields: ["name", "secret"] }],
        },
      },
    };

    const ui = createEntityUi<Viewer, "item">({
      entities: { item: entityOmittedParent },
      source: () => ({
        useRow: () => ({ data: null, loading: false }),
        useRows: () => ({ data: [], loading: false }),
        useCount: () => ({ data: 0, loading: false }),
        mutate: { create: createSpy, update: vi.fn(), remove: vi.fn() },
      }),
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });

    render(
      wrap(
        <ui.Form of="item" mode="create" fixed={{ parentId: "p-locked" }} />,
      ),
    );
    expect((getTestId("field-secret") as HTMLInputElement).value).toBe(
      "default-note",
    );
    type(getTestId("field-name"), "Widget");
    // User clears the defaulted optional field!
    type(getTestId("field-secret"), "");
    await act(async () => press(getTestId("form-submit")));

    expect(createSpy).toHaveBeenCalledTimes(1);
    const payload = createSpy.mock.calls[0]![0] as Record<string, unknown>;
    expect(payload["parentId"]).toBe("p-locked");
    expect(payload["name"]).toBe("Widget");
    // Cleared default MUST NOT be resurrected!
    expect(payload["secret"]).toBeUndefined();

    // Visible fixed field is locked read-only + .transform() schema works cleanly!
    const transformCreate = vi.fn(async (input: Record<string, unknown>) => ({
      id: "t-1",
      ...input,
    }));
    const transformedFormSchema = z
      .object({
        parentId: z.string().min(1),
        name: z.string().min(1),
      })
      .transform((v) => ({ ...v, name: v.name.toUpperCase() }));

    const entityWithVisibleFixed: EntityLike<Viewer, "item", ItemRow> = {
      ...makeItemEntity(),
      ui: {
        ...makeItemEntity().ui,
        form: {
          schema: transformedFormSchema,
          sections: [{ fields: ["parentId", "name"] }],
        },
      },
    };
    const ui2 = createEntityUi<Viewer, "item">({
      entities: { item: entityWithVisibleFixed },
      source: () => ({
        useRow: () => ({ data: null, loading: false }),
        useRows: () => ({ data: [], loading: false }),
        useCount: () => ({ data: 0, loading: false }),
        mutate: { create: transformCreate, update: vi.fn(), remove: vi.fn() },
      }),
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });

    const v2 = render(
      wrap(
        <ui2.Form of="item" mode="create" fixed={{ parentId: "p-locked" }} />,
      ),
    );
    const parentInput = v2.container.querySelector<HTMLInputElement>(
      '[data-testid="field-parentId"]',
    )!;
    expect(parentInput.hasAttribute("readonly")).toBe(true);
    type(
      v2.container.querySelector<HTMLInputElement>(
        '[data-testid="field-name"]',
      ),
      "hello",
    );
    await act(async () =>
      press(v2.container.querySelector('[data-testid="form-submit"]')),
    );
    expect(transformCreate).toHaveBeenCalledWith({
      parentId: "p-locked",
      name: "HELLO",
    });
  });
});

// ---------------------------------------------------------------------------
// MUST-FIX 14–17 & NIT 3–4: Hooks, React 19 types, minimal source, error states,
// custom RecordLink path, empty Hub divider
// ---------------------------------------------------------------------------

describe("R1 MUST-FIX 14-17 & NIT 3-4: hooks, React 19 slots, minimal sources, error states, and links", () => {
  it("supports real React hooks in useRefLabel and useRefLabels without crashing List", () => {
    const useStatefulRefLabel = (_ref: string, id: string | undefined) => {
      const [prefix, setPrefix] = useState("Initial");
      useEffect(() => {
        setPrefix("Resolved");
      }, []);
      return id ? `${prefix}:${id}` : undefined;
    };

    const row: ItemRow = {
      id: "1",
      parentId: "p1",
      name: "With Ref",
      refId: "t-42",
    };

    const ui = createEntityUi<Viewer, "item" | "target">({
      entities: { item: makeItemEntity() },
      source: () => ({
        useRow: () => ({ data: row, loading: false }),
        useRows: () => ({ data: [row], loading: false }),
        useCount: () => ({ data: 1, loading: false }),
        mutate: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
      }),
      useRefLabel: useStatefulRefLabel,
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });

    render(wrap(<ui.List of="item" />));
    expect(document.body.textContent).toContain("Resolved:t-42");

    // Batch `useRefLabels` hook also works at top level of List and participates in search!
    const useBatchLabels = () => {
      const [ready] = useState(true);
      return (_ref: string, id: string) =>
        ready && id === "t-42" ? "BatchLabel42" : undefined;
    };
    const uiBatch = createEntityUi<Viewer, "item" | "target">({
      entities: { item: makeItemEntity() },
      source: () => ({
        useRow: () => ({ data: row, loading: false }),
        useRows: () => ({ data: [row], loading: false }),
        useCount: () => ({ data: 1, loading: false }),
        mutate: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
      }),
      useRefLabels: useBatchLabels,
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });
    const batchView = render(wrap(<uiBatch.List of="item" />));
    expect(batchView.container.textContent).toContain("BatchLabel42");
  });

  it("accepts React 19 React.FC and ComponentType on EVERY slot and runs hooks inside cell/detail/editor", () => {
    const CellFC: FC<EntityFieldCellProps<ItemRow, Viewer>> = ({ value }) => {
      const [tag] = useState("cell-hook");
      return <Text testID="fc-cell">{`${tag}:${String(value)}`}</Text>;
    };
    const MobileCellCT: ComponentType<
      EntityFieldCellProps<ItemRow, Viewer>
    > = ({ value }) => <Text>{String(value)}</Text>;
    const DetailFC: FC<EntityFieldCellProps<ItemRow, Viewer>> = ({ value }) => {
      const [tag] = useState("detail-hook");
      return <Text testID="fc-detail">{`${tag}:${String(value)}`}</Text>;
    };
    const EditorCT: ComponentType<
      RecordFormFieldRenderProps<string, Record<string, unknown>>
    > = ({ field, value, onChange }) => {
      const [tag] = useState("editor-hook");
      return (
        <Input
          label={`${field.label} (${tag})`}
          value={String(value ?? "")}
          onChangeText={onChange}
          testID="ct-editor"
        />
      );
    };
    const PanelFC: FC<{ row: ItemRow; viewer: Viewer | undefined }> = ({
      row,
    }) => <Text>{row.name}</Text>;
    const SummaryCT: ComponentType<EntitySummaryProps<ItemRow, Viewer>> = ({
      rows,
    }) => <Text>{`Count ${rows.length}`}</Text>;
    const ViewFC: FC<EntityViewProps<ItemRow, Viewer>> = ({ rows }) => (
      <Text>{`Alt ${rows.length}`}</Text>
    );
    const ExtraFC: FC<EntityFormExtraProps<ItemRow, Viewer>> = () => (
      <Text>Extra</Text>
    );
    const FooterCT: ComponentType<
      EntityFormFooterProps<ItemRow, Viewer>
    > = () => <Text>Footer</Text>;
    const WholeDetailFC: FC<{ of: "other"; id: string }> = ({ id }) => (
      <Text>{id}</Text>
    );

    const bound = bindEntityUi(makeItemEntity(), {
      fields: {
        name: {
          cell: CellFC,
          mobileCell: MobileCellCT,
          detail: DetailFC,
          editor: EditorCT,
        },
      },
      panels: [{ key: "p", title: "Panel", Component: PanelFC }],
      summaries: { s: SummaryCT },
      views: { alt: { title: "Alt", Component: ViewFC } },
      form: { Extra: ExtraFC, Footer: FooterCT },
      actions: () => [
        { id: "a", slot: "bar", label: "Act", icon: Download, run: () => {} },
      ],
    });

    const otherBound = bindEntityUi(
      { ...makeItemEntity(), ref: "other" as const, path: "/others" as const },
      { Detail: WholeDetailFC },
    );

    const row: ItemRow = { id: "1", parentId: "p1", name: "Hooked" };
    const ui = createEntityUi<Viewer, "item" | "other">({
      entities: { item: bound, other: otherBound },
      source: () => ({
        useRow: () => ({ data: row, loading: false }),
        useRows: () => ({ data: [row], loading: false }),
        useCount: () => ({ data: 1, loading: false }),
        mutate: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
      }),
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });

    render(
      wrap(
        <View>
          <ui.List of="item" />
          <ui.Detail of="item" id="1" hideBreadcrumbs hideHub />
          <ui.Form of="item" mode="create" />
        </View>,
      ),
    );
    expect(getTestId("fc-cell").textContent).toBe("cell-hook:Hooked");
    expect(getTestId("fc-detail").textContent).toBe("detail-hook:Hooked");
    expect(getTestId("ct-editor")).toBeTruthy();
  });

  it("renders RelatedPage and Hub counts with a minimal EntitySource (no getRow/getCount) and resolves plain-node parents cleanly", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const parentRow: ItemRow = { id: "p1", parentId: "root", name: "Parent 1" };
    const childRow: ItemRow = { id: "c1", parentId: "p1", name: "Child 1" };

    const parentEntity: EntityLike<Viewer, "parent", ItemRow> = {
      ...makeItemEntity(),
      ref: "parent",
      path: "/parents",
      relationships: [
        {
          key: "children",
          title: "Children",
          to: "child",
          foreignKey: "parentId",
          onDelete: "cascade",
          filter: "parentId",
        },
      ],
    };
    const childEntity: EntityLike<Viewer, "child", ItemRow> = {
      ...makeItemEntity(),
      ref: "child",
      path: "/children",
    };
    const plainNode: NodeLike<
      Viewer,
      "plain",
      { id: string; key: string; name: string }
    > = {
      ref: "plain",
      title: "Plain",
      path: "/plain",
      audience: ["staff"],
      record: {
        heading: (r) => r.name,
        path: (r) => `/plain/${r.key}/overview`,
      },
    };

    // Minimal sources: ONLY useRow, useRows, useCount, mutate (NO getRow, NO getCount)!
    const minimalParentSource: EntitySource<ItemRow, any, any> = {
      useRow: (id) => ({
        data: id === "p1" ? parentRow : null,
        loading: false,
      }),
      useRows: () => ({ data: [parentRow], loading: false }),
      useCount: () => ({ data: 1, loading: false }),
      mutate: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
    };
    const minimalChildSource: EntitySource<ItemRow, any, any> = {
      useRow: () => ({ data: childRow, loading: false }),
      useRows: (q) => ({
        data: q?.["parentId"] === "p1" ? [childRow] : [],
        loading: false,
      }),
      useCount: (q) => ({
        data: q?.["parentId"] === "p1" ? 1 : 0,
        loading: false,
      }),
      mutate: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
    };

    const router = makeRouter();
    const ui = createEntityUi<Viewer, "parent" | "child" | "plain">({
      entities: { parent: parentEntity, child: childEntity },
      nodes: { plain: plainNode },
      source: (ref) =>
        ref === "parent" ? minimalParentSource : minimalChildSource,
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router,
    });

    // 1) Hub shows live count "1" with minimal source!
    const view = render(
      wrap(<ui.Hub from="parent" row={parentRow} />, queryClient),
    );
    await settleQueries(queryClient);
    expect(view.container.textContent).toContain("Children");
    expect(view.container.textContent).toContain("1");

    // 2) RelatedPage loads scoped Child 1 immediately (never hangs on skeleton)!
    view.rerender(
      wrap(
        <ui.RelatedPage from="parent" id="p1" rel="children" />,
        queryClient,
      ),
    );
    await settleQueries(queryClient);
    expect(queryTestId("relationship-page-loading")).toBeNull();
    expect(view.container.textContent).toContain("Child 1");

    // 3) Plain node parent without recordQuery resolves cleanly to Not Found (never hangs)!
    view.rerender(
      wrap(<ui.RelatedPage from="plain" id="x1" rel="any" />, queryClient),
    );
    await settleQueries(queryClient);
    expect(getTestId("relationship-page-not-found")).toBeTruthy();

    // 4) NIT 3: RecordLink respects plain node's custom `record.path`!
    view.rerender(
      wrap(
        <ui.RecordLink
          to="plain"
          id="x1"
          row={{ id: "x1", key: "ENG", name: "Engineering" }}
          testID="custom-path-link"
        >
          Engineering
        </ui.RecordLink>,
        queryClient,
      ),
    );
    press(getTestId("custom-path-link"));
    expect(router.push).toHaveBeenCalledWith("/plain/ENG/overview");
  });

  it("shows error + Retry on failed initial Detail load, preserves row on failed refresh, enforces Detail read gate, and omits empty Hub section", () => {
    const retrySpy = vi.fn();
    let rowState: SourceState<ItemRow | null> = {
      data: null,
      loading: false,
      error: "Database unreachable",
      refetch: retrySpy,
    };

    const entityWithHiddenRel: EntityLike<Viewer, "item", ItemRow> = {
      ...makeItemEntity(),
      access: {
        audience: ["staff"],
        read: (_v, row) => row.id !== "forbidden",
        create: () => true,
        update: () => true,
        remove: () => false,
      },
      relationships: [
        {
          key: "hiddenOnly",
          title: "Hidden Only",
          to: "item",
          foreignKey: "parentId",
          onDelete: "cascade",
          filter: "parentId",
          visible: () => false,
        },
      ],
    };

    const ui = createEntityUi<Viewer, "item">({
      entities: { item: entityWithHiddenRel },
      source: () => ({
        useRow: () => rowState,
        useRows: () => ({ data: [], loading: false }),
        useCount: () => ({ data: 0, loading: false }),
        mutate: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
      }),
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });

    // 1) Failed initial load shows error + Try again (NOT "Record not found").
    const view = render(wrap(<ui.Detail of="item" id="1" hideBreadcrumbs />));
    expect(queryTestId("detail-missing")).toBeNull();
    expect(getTestId("detail-error").textContent).toContain(
      "Database unreachable",
    );
    press(getTestId("detail-retry"));
    expect(retrySpy).toHaveBeenCalledTimes(1);

    // 2) Failed background refresh keeps row visible AND shows error banner!
    // Also NIT 4: all relationships are hidden, so `detail-hub-item` divider is NOT rendered!
    rowState = {
      data: { id: "1", parentId: "p1", name: "Still Visible" },
      loading: false,
      error: "Refresh failed",
      refetch: retrySpy,
    };
    view.rerender(wrap(<ui.Detail of="item" id="1" hideBreadcrumbs />));
    expect(view.container.textContent).toContain("Still Visible");
    expect(getTestId("detail-error").textContent).toContain("Refresh failed");
    expect(queryTestId("detail-hub-item")).toBeNull();

    // 3) Detail read gate hides forbidden record completely (shows missing, no data leak).
    rowState = {
      data: { id: "forbidden", parentId: "p1", name: "Top Secret Row" },
      loading: false,
    };
    view.rerender(wrap(<ui.Detail of="item" id="forbidden" hideBreadcrumbs />));
    expect(getTestId("detail-missing")).toBeTruthy();
    expect(view.container.textContent).not.toContain("Top Secret Row");
  });
});
