// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, type ReactNode } from "react";
import { View } from "react-native";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { z as z3 } from "zod3";
import { UIProvider } from "../theme/UIProvider";
import { getTestId, queryTestId, wait } from "../testing/queries";
import { press, render, type } from "../testing/render";
import {
  bindEntityUi,
  createEntityUi,
  type EntityLike,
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

const BaseRowSchema = z.object({
  id: z.string(),
  parentId: z.string(),
  name: z.string(),
  notes: z.string().optional(),
  status: z.string().optional(),
  secretParentId: z.string().optional(),
  projectId: z.string().optional(),
});
type BaseRow = z.output<typeof BaseRowSchema>;
const BaseCreateSchema = z.object({
  parentId: z.string().min(1),
  name: z.string().min(1),
  notes: z.string().optional(),
  status: z.string().optional(),
});
const BaseUpdateSchema = BaseCreateSchema.partial();
const BaseListSchema = z.object({});

const makeBaseEntity = (
  overrides?: Partial<EntityLike<Viewer, "item", BaseRow>>,
): EntityLike<Viewer, "item", BaseRow> => ({
  ref: "item",
  noun: { singular: "item", plural: "items" },
  path: "/items",
  schemas: {
    row: BaseRowSchema,
    create: BaseCreateSchema,
    update: BaseUpdateSchema,
    list: BaseListSchema,
  },
  key: { fields: ["id"] },
  heading: (r) => r.name,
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
      notes: { label: "Notes" },
      status: { label: "Status" },
      secretParentId: {
        label: "Secret parent",
        format: { as: "ref", to: "secretParent", empty: "No parent" },
      },
      projectId: {
        label: "Project",
        format: { as: "ref", to: "project", empty: "No project" },
      },
    },
    form: {
      sections: [{ fields: ["name", "notes"] }],
    },
    table: {
      columns: ["name"],
      mobile: { title: "name" },
      search: ["name"],
      sort: { key: "name", direction: "asc" },
    },
    detail: {
      sections: [{ fields: ["name", "secretParentId", "projectId"] }],
    },
  },
  ...overrides,
});

// ---------------------------------------------------------------------------
// MUST-FIX 1: Strict form schema rejects undeclared fixed parent key
// ---------------------------------------------------------------------------

describe("R2 MUST-FIX 1: strict form schema with undeclared fixed parent key", () => {
  it("validates z.strictObject({ name }) with fixed={ parentId } and submits cleanly", async () => {
    const createSpy = vi.fn(async (input: Record<string, unknown>) => ({
      id: "strict-1",
      ...input,
    }));
    const strictFormSchema = z.strictObject({
      name: z.string().min(1),
    });

    const entity = makeBaseEntity({
      ui: {
        ...makeBaseEntity().ui,
        form: {
          schema: strictFormSchema,
          sections: [{ fields: ["name"] }],
        },
      },
    });

    const ui = createEntityUi<Viewer, "item">({
      entities: { item: entity },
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
      wrap(<ui.Form of="item" mode="create" fixed={{ parentId: "p-99" }} />),
    );
    type(getTestId("field-name"), "Strict Item");
    await act(async () => press(getTestId("form-submit")));

    expect(createSpy).toHaveBeenCalledExactlyOnceWith({
      name: "Strict Item",
      parentId: "p-99",
    });
  });
});

// ---------------------------------------------------------------------------
// MUST-FIX 2: Zod 3 .refine() & .transform() + omitted fixed key + when-hidden required field
// ---------------------------------------------------------------------------

describe("R2 MUST-FIX 2: Zod 3 .refine() and .transform() with fixed key and when-hidden required field", () => {
  it.each([
    ["Zod 3 .refine() with declared fixed key", "refine", true],
    ["Zod 3 .refine() with undeclared fixed key", "refine", false],
    ["Zod 3 .transform() with declared fixed key", "transform", true],
    ["Zod 3 .transform() with undeclared fixed key", "transform", false],
  ] as const)(
    "%s renders and submits without crashing",
    async (_label, kind, declareFixed) => {
      const createSpy = vi.fn(async (input: Record<string, unknown>) => ({
        id: "z3-1",
        ...input,
      }));

      const baseObj = declareFixed
        ? z3.object({
            parentId: z3.string().min(1),
            mode: z3.string(),
            extra: z3.string().min(3),
          })
        : z3.object({
            mode: z3.string(),
            extra: z3.string().min(3),
          });

      const formSchema =
        kind === "refine"
          ? baseObj.refine((v) => v.mode !== "bad", "Bad mode")
          : baseObj.transform((v) => ({ ...v, transformed: true }));

      const rowSchema = z3.object({
        id: z3.string(),
        parentId: z3.string(),
        mode: z3.string(),
        extra: z3.string().optional(),
      });

      const entity: EntityLike<Viewer, "z3item"> = {
        ref: "z3item",
        noun: { singular: "item", plural: "items" },
        path: "/z3",
        schemas: {
          row: rowSchema,
          create: baseObj,
          update: baseObj.partial(),
          list: z3.object({}),
        },
        key: { fields: ["id"] },
        heading: (r) => String(r["mode"] ?? ""),
        access: {
          audience: ["staff"],
          create: () => true,
          update: () => true,
          remove: () => true,
        },
        ui: {
          fields: {
            mode: { label: "Mode" },
            extra: {
              label: "Extra",
              when: (draft) => draft["mode"] === "advanced",
            },
          },
          form: {
            schema: formSchema,
            defaults: () => ({ mode: "simple" }),
            sections: [{ fields: ["mode", "extra"] }],
          },
          table: {
            columns: ["mode"],
            mobile: { title: "mode" },
            search: ["mode"],
            sort: { key: "mode", direction: "asc" },
          },
        },
      };

      const ui = createEntityUi<Viewer, "z3item">({
        entities: { z3item: entity },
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
          <ui.Form of="z3item" mode="create" fixed={{ parentId: "p-z3" }} />,
        ),
      );
      expect(queryTestId("field-extra")).toBeNull();
      await act(async () => press(getTestId("form-submit")));
      expect(createSpy).toHaveBeenCalledTimes(1);
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          mode: "simple",
          parentId: "p-z3",
          ...(kind === "transform" ? { transformed: true } : {}),
        }),
      );
    },
  );
});

// ---------------------------------------------------------------------------
// MUST-FIX 3 & NIT 2: Stable List tree across count row changes + per-relationship row filtering
// ---------------------------------------------------------------------------

describe("R2 MUST-FIX 3 & NIT 2: List count stability and per-relationship row filtering", () => {
  it("preserves List search text, open Create dialog, and afterSave saved-ID retry state when first row arrives", async () => {
    let rows: BaseRow[] = [];
    let afterSaveAttempts = 0;
    const createSpy = vi.fn(async (input: Record<string, unknown>) => {
      const next: BaseRow = {
        id: `row-${rows.length + 1}`,
        parentId: String(input["parentId"] ?? "p1"),
        name: String(input["name"] ?? ""),
      };
      rows = [...rows, next];
      return next;
    });
    const afterSaveSpy = vi.fn(async () => {
      afterSaveAttempts += 1;
      if (afterSaveAttempts === 1) throw new Error("Upload failed");
    });

    const entity = makeBaseEntity({
      relationships: [
        {
          key: "tasks",
          title: "Tasks",
          to: "item",
          foreignKey: "parentId",
          onDelete: "cascade",
          filter: "parentId",
          visible: (_v, r) => r.name.length > 0,
        },
      ],
      ui: {
        ...makeBaseEntity().ui,
        form: {
          schema: z.object({ name: z.string().min(1) }),
          sections: [{ fields: ["name"] }],
        },
        table: {
          columns: ["name", "tasks.count"],
          mobile: { title: "name" },
          search: ["name"],
          sort: { key: "name", direction: "asc" },
        },
      },
    });

    const bound = bindEntityUi(entity, {
      form: { afterSave: afterSaveSpy },
    });

    const useColumnCounts = vi.fn(() => ({ tasks: new Map([["row-1", 2]]) }));

    const ui = createEntityUi<Viewer, "item">({
      entities: { item: bound },
      source: () => ({
        useRow: () => ({ data: null, loading: false }),
        useRows: () => ({ data: rows, loading: false }),
        useCount: () => ({ data: rows.length, loading: false }),
        mutate: { create: createSpy, update: vi.fn(), remove: vi.fn() },
      }),
      useColumnCounts,
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });

    // Start on empty list, type search text, open Create dialog!
    const view = render(wrap(<ui.List of="item" />));
    const searchInput = document.querySelector<HTMLInputElement>(
      'input[placeholder="Search items"]',
    )!;
    type(searchInput, "alpha");
    press(getTestId("entity-create-item"));
    type(getTestId("field-name"), "Alpha One");

    // Submit: create adds row-1 to `rows`, afterSave throws!
    await act(async () => press(getTestId("form-submit")));
    // Rerender so `useRows` now returns `[row-1]` (transitioning 0 -> 1 row-gated count rows!).
    view.rerender(wrap(<ui.List of="item" />));

    // Search text MUST survive, Create dialog MUST stay open, and retry MUST NOT call create twice!
    expect(
      document.querySelector<HTMLInputElement>(
        'input[placeholder="Search items"]',
      )?.value,
    ).toBe("alpha");
    expect(queryTestId("form-submit")).not.toBeNull();
    await act(async () => press(getTestId("form-submit")));
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(afterSaveSpy).toHaveBeenCalledTimes(2);
  });

  it("filters rows per relationship so a count hook never receives rows hidden for a relationship", () => {
    const row1: BaseRow = { id: "r1", parentId: "p1", name: "OnlyA" };
    const row2: BaseRow = { id: "r2", parentId: "p1", name: "OnlyB" };

    const entity = makeBaseEntity({
      relationships: [
        {
          key: "relA",
          title: "Rel A",
          to: "item",
          foreignKey: "parentId",
          onDelete: "cascade",
          filter: "parentId",
          visible: (_v, r) => r.id === "r1",
        },
        {
          key: "relB",
          title: "Rel B",
          to: "item",
          foreignKey: "parentId",
          onDelete: "cascade",
          filter: "parentId",
          visible: (_v, r) => r.id === "r2",
        },
      ],
      ui: {
        ...makeBaseEntity().ui,
        table: {
          columns: ["name", "relA.count", "relB.count"],
          mobile: { title: "name" },
          search: ["name"],
          sort: { key: "name", direction: "asc" },
        },
      },
    });

    const calls: Array<{ rels: string[]; rowIds: string[] }> = [];
    const useColumnCounts = vi.fn(
      ({
        relationships,
        rows,
      }: {
        readonly relationships: readonly { readonly key: string }[];
        readonly rows: readonly Record<string, unknown>[];
      }) => {
        calls.push({
          rels: relationships.map((r) => r.key),
          rowIds: rows.map((r) => String(r["id"])),
        });
        return {
          relA: new Map([["r1", 5]]),
          relB: new Map([["r2", 7]]),
        };
      },
    );

    const ui = createEntityUi<Viewer, "item">({
      entities: { item: entity },
      source: () => ({
        useRow: () => ({ data: null, loading: false }),
        useRows: () => ({ data: [row1, row2], loading: false }),
        useCount: () => ({ data: 2, loading: false }),
        mutate: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
      }),
      useColumnCounts,
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });

    render(wrap(<ui.List of="item" />));

    // relA MUST only receive r1; relB MUST only receive r2 (never a blind union [r1, r2])!
    expect(calls).toEqual([
      { rels: ["relA"], rowIds: ["r1"] },
      { rels: ["relB"], rowIds: ["r2"] },
    ]);
  });
});

// ---------------------------------------------------------------------------
// MUST-FIX 4 & NIT 1: Clearing optional field on afterSave retry + non-form defaults
// ---------------------------------------------------------------------------

describe("R2 MUST-FIX 4 & NIT 1: retry patch clears fields & non-form defaults persist", () => {
  it("sends explicitly cleared optional field to update on retry and preserves defaults for keys not on the form", async () => {
    let attempts = 0;
    const createSpy = vi.fn(async (input: Record<string, unknown>) => ({
      id: "saved-1",
      parentId: String(input["parentId"] ?? ""),
      name: String(input["name"] ?? ""),
      notes: input["notes"] as string | undefined,
      status: input["status"] as string | undefined,
    }));
    const updateSpy = vi.fn(
      async (id: string, patch: Record<string, unknown>) => ({
        id,
        parentId: String(patch["parentId"] ?? ""),
        name: String(patch["name"] ?? ""),
        notes: patch["notes"] as string | undefined,
        status: patch["status"] as string | undefined,
      }),
    );

    const entity = makeBaseEntity({
      ui: {
        ...makeBaseEntity().ui,
        form: {
          // `status` is NOT in `sections`, so its default ("open") should be sent on create.
          // `notes` IS in `sections`: clearing it on retry MUST send `notes: undefined` to `update`.
          defaults: () => ({ status: "open", notes: "initial-note" }),
          sections: [{ fields: ["name", "notes"] }],
        },
      },
    });

    const bound = bindEntityUi(entity, {
      form: {
        afterSave: async () => {
          attempts += 1;
          if (attempts === 1) throw new Error("Upload failed");
        },
      },
    });

    const ui = createEntityUi<Viewer, "item">({
      entities: { item: bound },
      source: () => ({
        useRow: () => ({ data: null, loading: false }),
        useRows: () => ({ data: [], loading: false }),
        useCount: () => ({ data: 0, loading: false }),
        mutate: { create: createSpy, update: updateSpy, remove: vi.fn() },
      }),
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });

    render(
      wrap(<ui.Form of="item" mode="create" fixed={{ parentId: "p1" }} />),
    );
    type(getTestId("field-name"), "My Item");
    // Attempt 1: create includes non-form default `status: "open"` and `notes: "initial-note"`.
    await act(async () => press(getTestId("form-submit")));
    expect(createSpy).toHaveBeenCalledExactlyOnceWith({
      parentId: "p1",
      name: "My Item",
      notes: "initial-note",
      status: "open",
    });

    // Clear the optional `notes` field, then retry!
    type(getTestId("field-notes"), "");
    await act(async () => press(getTestId("form-submit")));

    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy).toHaveBeenCalledTimes(1);
    const [updatedId, patch] = updateSpy.mock.calls[0]!;
    expect(updatedId).toBe("saved-1");
    expect(Object.hasOwn(patch, "notes")).toBe(true);
    expect(patch["notes"]).toBeUndefined();
    expect(patch["name"]).toBe("My Item");
    expect(patch["status"]).toBe("open");
  });
});

// ---------------------------------------------------------------------------
// MUST-FIX 5 & NIT 3, 4, 5: RelatedPage refresh, ref label audience gating,
// Detail RecordLink custom path, and killing R2 Probes 10 & 13c
// ---------------------------------------------------------------------------

describe("R2 MUST-FIX 5 & NIT 3-5: minimal-source refresh, ref audience gating, and missing gate tests", () => {
  it("keeps RelatedPage rendered (never 'Not found') when minimal source returns { data: row, loading: true }", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const parentRow: BaseRow = { id: "p1", parentId: "root", name: "Parent" };
    const childRow: BaseRow = { id: "c1", parentId: "p1", name: "Child Row" };

    const parentEntity = makeBaseEntity({
      ref: "item",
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
    });
    const childEntity: EntityLike<Viewer, "child", BaseRow> = {
      ...makeBaseEntity(),
      ref: "child",
      path: "/children",
    };

    const ui = createEntityUi<Viewer, "item" | "child">({
      entities: { item: parentEntity, child: childEntity },
      source: (ref) =>
        ref === "item"
          ? {
              // Refreshing: data exists while loading is still true!
              useRow: () => ({ data: parentRow, loading: true }),
              useRows: () => ({ data: [parentRow], loading: false }),
              useCount: () => ({ data: 1, loading: false }),
              mutate: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
            }
          : {
              useRow: () => ({ data: childRow, loading: false }),
              useRows: () => ({ data: [childRow], loading: false }),
              useCount: () => ({ data: 1, loading: false }),
              mutate: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
            },
      useViewer: () => ({ id: "s1", role: "staff" }),
      matchesAudience,
      router: makeRouter(),
    });

    render(
      wrap(<ui.RelatedPage from="item" id="p1" rel="children" />, queryClient),
    );
    await settleQueries(queryClient);

    expect(queryTestId("relationship-page-not-found")).toBeNull();
    expect(document.body.textContent).toContain("Child Row");
  });

  it("gates reference labels by target audience in List & Detail, resolves Detail RecordLink custom path, and kills Detail remove-gate and RelatedPage audience-gate mutations", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const router = makeRouter();
    const row: BaseRow = {
      id: "1",
      parentId: "p1",
      name: "Shared Record",
      secretParentId: "sp-1",
      projectId: "proj-1",
    };
    const projectRow = { id: "proj-1", key: "ENG", name: "Engineering" };
    // Pre-populate cache for plain node `project` so Detail RecordLink resolves `record.path` even without `useLookup`!
    queryClient.setQueryData(
      ["phouse-entities", "record", "project", "proj-1"],
      projectRow,
    );

    const secretParentEntity: EntityLike<Viewer, "secretParent", BaseRow> = {
      ...makeBaseEntity(),
      ref: "secretParent",
      path: "/secret-parents",
      access: {
        audience: ["staff"],
        create: () => false,
        update: () => false,
        remove: () => false,
      },
    };
    const projectNode: NodeLike<
      Viewer,
      "project",
      { id: string; key: string; name: string }
    > = {
      ref: "project",
      title: "Projects",
      path: "/projects",
      audience: ["staff", "client"],
      record: {
        heading: (p) => p.name,
        path: (p) => `/projects/${p.key}/issues`,
      },
    };

    const sharedEntity = makeBaseEntity({
      access: {
        audience: ["staff", "client"],
        create: () => false,
        update: () => false,
        // Probe 10: client cannot remove, staff can remove!
        remove: (v) => v.role === "staff",
      },
      ui: {
        ...makeBaseEntity().ui,
        table: {
          columns: ["name", "secretParentId"],
          mobile: { title: "name" },
          search: ["name"],
          sort: { key: "name", direction: "asc" },
        },
      },
    });

    const recordQueryFnSpy = vi.fn(async () => row);
    const recordQuerySpy = vi.fn((ref: string, id: string) => ({
      queryKey: ["rec", ref, id],
      queryFn: recordQueryFnSpy,
    }));
    const secretUseRowSpy = vi.fn((): SourceState<BaseRow | null> => ({
      data: row,
      loading: false,
    }));

    let currentViewer: Viewer = { id: "c1", role: "client" };

    const ui = createEntityUi<Viewer, "item" | "secretParent" | "project">({
      entities: { item: sharedEntity, secretParent: secretParentEntity },
      nodes: { project: projectNode },
      source: (ref) => ({
        useRow:
          ref === "secretParent"
            ? secretUseRowSpy
            : () => ({ data: row, loading: false }),
        useRows: () => ({ data: [row], loading: false }),
        useCount: () => ({ data: 1, loading: false }),
        mutate: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
      }),
      // App's label hooks intentionally return a label even for staff-only `secretParent`
      // to prove `phouse-ui/entities` gates them by target audience!
      useRefLabel: (ref, id) =>
        ref === "secretParent"
          ? "CONFIDENTIAL-PARENT"
          : id === "proj-1"
            ? "Engineering"
            : undefined,
      useRefLabels: () => (ref, id) =>
        ref === "secretParent"
          ? "CONFIDENTIAL-PARENT"
          : id === "proj-1"
            ? "Engineering"
            : undefined,
      recordQuery: recordQuerySpy,
      useViewer: () => currentViewer,
      matchesAudience,
      router,
    });

    // 1) NIT 3: Client MUST NOT see "CONFIDENTIAL-PARENT" in List or Detail!
    // 2) Probe 10: Client has `access.remove === false` -> `detail-more` overflow menu MUST NOT exist!
    // 3) NIT 4: Detail ref RecordLink to `project` uses custom `record.path` (`/projects/ENG/issues`)!
    const view = render(
      wrap(
        <View>
          <ui.List of="item" />
          <ui.Detail of="item" id="1" hideBreadcrumbs hideHub />
          {/* Probe 13c: client opening RelatedPage for staff-only `secretParent` triggers zero queries! */}
          <ui.RelatedPage from="secretParent" id="sp-1" rel="items" />
        </View>,
        queryClient,
      ),
    );
    await settleQueries(queryClient);

    expect(view.container.textContent).not.toContain("CONFIDENTIAL-PARENT");
    expect(queryTestId("detail-more")).toBeNull();
    expect(getTestId("relationship-page-not-found")).toBeTruthy();
    expect(recordQuerySpy).not.toHaveBeenCalledWith("secretParent", "sp-1");
    expect(recordQueryFnSpy).not.toHaveBeenCalled();
    expect(secretUseRowSpy).not.toHaveBeenCalled();

    press(getTestId("detail-ref-project-proj-1"));
    expect(router.push).toHaveBeenCalledWith("/projects/ENG/issues");

    // Probe 10 positive check: Staff has `access.remove === true` -> `detail-more` IS rendered and contains Delete!
    currentViewer = { id: "s1", role: "staff" };
    view.rerender(
      wrap(<ui.Detail of="item" id="1" hideBreadcrumbs hideHub />, queryClient),
    );
    expect(getTestId("detail-more")).toBeTruthy();
    press(getTestId("detail-more"));
    await wait(20);
    expect(getTestId("entity-delete-item")).toBeTruthy();
    expect(view.container.textContent).toContain("CONFIDENTIAL-PARENT");
  });
});

// ---------------------------------------------------------------------------
// R3 MUST-FIX 1, 2 & NIT 1: RecordLink passive cache lookup, audience gate,
// custom recordQuery key, and Zod 4 z.preprocess() with omitted fixed key
// ---------------------------------------------------------------------------

describe("R3 MUST-FIX 1-2 & NIT 1: passive RecordLink and Zod 4 z.preprocess()", () => {
  it("never calls source.getRow during RecordLink renders (even if getRow rejects), gates cached custom paths by audience, and honors custom recordQuery.queryKey", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const router = makeRouter();
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => unhandled.push(reason);
    process.on("unhandledRejection", onUnhandled);

    try {
      const rejectingGetRow = vi.fn(async () => {
        throw new Error("offline");
      });

      const staffEntity = makeBaseEntity({
        ref: "item",
        access: {
          audience: ["staff"],
          create: () => false,
          update: () => false,
          remove: () => false,
        },
        record: {
          heading: (r) => r.name,
          path: (r) => `/items/slug/${r.name.toLowerCase()}`,
        },
      });

      const customRecordQuery = (ref: "item", id: string) => ({
        queryKey: ["app-custom-record", ref, id] as const,
        queryFn: async () => null,
      });

      let currentViewer: Viewer = { id: "s1", role: "staff" };

      const ui = createEntityUi<Viewer, "item">({
        entities: { item: staffEntity },
        source: () => ({
          useRow: () => ({ data: null, loading: false }),
          useRows: () => ({ data: [], loading: false }),
          useCount: () => ({ data: 0, loading: false }),
          getRow: rejectingGetRow,
          mutate: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
        }),
        recordQuery: customRecordQuery,
        useViewer: () => currentViewer,
        matchesAudience,
        router,
      });

      // 1) Render RecordLink 3 times without cache: getRow MUST NEVER be called (0 calls, 0 unhandled rejections).
      const view = render(
        wrap(
          <ui.RecordLink to="item" id="i-1" testID="r3-link">
            Item 1
          </ui.RecordLink>,
          queryClient,
        ),
      );
      view.rerender(
        wrap(
          <ui.RecordLink to="item" id="i-1" testID="r3-link">
            Item 1 (2)
          </ui.RecordLink>,
          queryClient,
        ),
      );
      view.rerender(
        wrap(
          <ui.RecordLink to="item" id="i-1" testID="r3-link">
            Item 1 (3)
          </ui.RecordLink>,
          queryClient,
        ),
      );
      await wait(15);
      expect(rejectingGetRow).not.toHaveBeenCalled();
      expect(unhandled).toEqual([]);

      // 2) NIT 1: Populate custom `config.recordQuery(to, id).queryKey` -> staff gets custom `record.path`!
      queryClient.setQueryData(customRecordQuery("item", "i-1").queryKey, {
        id: "i-1",
        parentId: "p1",
        name: "SecretSlug",
      });
      view.rerender(
        wrap(
          <ui.RecordLink to="item" id="i-1" testID="r3-link">
            Item 1
          </ui.RecordLink>,
          queryClient,
        ),
      );
      press(getTestId("r3-link"));
      expect(router.push).toHaveBeenLastCalledWith("/items/slug/secretslug");
      expect(rejectingGetRow).not.toHaveBeenCalled();

      // 3) Out-of-audience client viewer MUST NOT read cached row into custom `record.path` or call `getRow`!
      currentViewer = { id: "c1", role: "client" };
      view.rerender(
        wrap(
          <ui.RecordLink to="item" id="i-1" testID="r3-link">
            Item 1
          </ui.RecordLink>,
          queryClient,
        ),
      );
      press(getTestId("r3-link"));
      expect(router.push).toHaveBeenLastCalledWith("/items/i-1");
      expect(rejectingGetRow).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", onUnhandled);
    }
  });

  it("injects omitted fixed key into Zod 4 z.preprocess(fn, z.object({ name, parentId })) and saves cleanly", async () => {
    const createSpy = vi.fn(async (input: Record<string, unknown>) => ({
      id: "pre-1",
      ...input,
    }));

    const preprocessSchema = z.preprocess(
      (raw) => {
        if (typeof raw === "object" && raw !== null) {
          const obj = raw as Record<string, unknown>;
          return {
            ...obj,
            name:
              typeof obj["name"] === "string"
                ? obj["name"].trim()
                : obj["name"],
          };
        }
        return raw;
      },
      z.object({
        name: z.string().min(1),
        parentId: z.string().min(1),
      }),
    );

    const entity = makeBaseEntity({
      ui: {
        ...makeBaseEntity().ui,
        form: {
          schema: preprocessSchema,
          sections: [{ fields: ["name"] }],
        },
      },
    });

    const ui = createEntityUi<Viewer, "item">({
      entities: { item: entity },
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
      wrap(<ui.Form of="item" mode="create" fixed={{ parentId: "p-pre" }} />),
    );
    type(getTestId("field-name"), "  Preprocessed  ");
    await act(async () => press(getTestId("form-submit")));

    expect(createSpy).toHaveBeenCalledExactlyOnceWith({
      name: "Preprocessed",
      parentId: "p-pre",
    });
  });
});
