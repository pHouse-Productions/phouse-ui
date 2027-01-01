import { describe, expect, it, vi } from "vitest";
import {
  buildEntitySearchText,
  createAfterSaveGuard,
  deriveNavigationItems,
  formatEntityValue,
  formatMoneyCents,
  getEntityKey,
  getEntityRecordPath,
  getEnumTone,
  parseRelationshipCountColumn,
  resolveColumnSortValue,
  resolveColumnValueType,
  resolveMobileSlot,
  resolveNodeRecordHref,
  resolveTableColumns,
  serializeKeyPart,
  type EntityLike,
  type NodeLike,
} from "./index";

type Viewer = { id: string; group: "staff" | "guest" };
const matchesAudience = (
  viewer: Viewer | undefined,
  audience: readonly string[],
) => Boolean(viewer && audience.includes(viewer.group));

const stubSchema = {
  _input: {} as Record<string, unknown>,
  _output: {} as Record<string, unknown>,
  shape: {},
  safeParse: (v: unknown) => ({
    success: true as const,
    data: (v ?? {}) as Record<string, unknown>,
  }),
};

const sampleEntity: EntityLike<Viewer, "order"> = {
  ref: "order",
  noun: { singular: "order", plural: "orders" },
  path: "/orders",
  icon: "wallet",
  schemas: {
    row: stubSchema,
    create: stubSchema,
    update: stubSchema,
    list: stubSchema,
  },
  key: { fields: ["id"] },
  heading: (row) => String(row["vendor"] ?? ""),
  relationships: [
    {
      key: "items",
      title: "Items",
      to: "item",
      foreignKey: "orderId",
      onDelete: "cascade",
      filter: "orderIds",
    },
  ],
  access: {
    audience: ["staff"],
    create: (v) => v.group === "staff",
    update: (v) => v.group === "staff",
    remove: (v) => v.group === "staff",
  },
  ui: {
    fields: {
      vendor: { label: "Vendor" },
      notes: { label: "Notes" },
      currency: { label: "Currency" },
      totalCents: {
        label: "Total",
        format: { as: "money", currency: "currency" },
        sortBy: "totalCad",
      },
      status: {
        label: "Status",
        format: {
          as: "enum",
          labels: { open: "Open", paid: "Paid" },
          tones: { open: "warning", paid: "success" },
        },
      },
      date: { label: "Date", format: { as: "date" } },
      projectId: {
        label: "Project",
        format: { as: "ref", to: "project", empty: "No project" },
      },
    },
    computed: {
      totalCad: {
        label: "Total in CAD",
        format: { as: "money", currency: "CAD" },
        value: (row) =>
          row["currency"] === "USD"
            ? Math.round(Number(row["totalCents"]) * 1.4)
            : Number(row["totalCents"]),
      },
    },
    table: {
      columns: ["vendor", "totalCents", "items.count", "status"],
      hidden: ["date", "vendor"],
      mobile: {
        title: "vendor",
        subtitle: "date",
        badge: "status",
        value: "totalCents",
        meta: ["items.count"],
      },
      search: ["vendor", "notes"],
      sort: { key: "date", direction: "desc" },
    },
  },
};

describe("phouse-ui/entities/core", () => {
  it("formats money (literal and row-field currency), enums, refs, booleans, and percents", () => {
    expect(formatMoneyCents(125050, "CAD")).toBe("$1,250.50 CAD");
    expect(formatMoneyCents(-500, "EUR")).toBe("-€5.00 EUR");
    expect(
      formatEntityValue(
        10000,
        { as: "money", currency: "currency" },
        { currency: "USD" },
      ),
    ).toBe("$100.00 USD");
    expect(formatEntityValue(75, { as: "percent" })).toBe("75%");
    expect(formatEntityValue(true, { as: "boolean" })).toBe("Yes");
    expect(formatEntityValue(false, { as: "boolean" })).toBe("No");
    expect(
      formatEntityValue("paid", sampleEntity.ui.fields["status"]?.format),
    ).toBe("Paid");
    expect(getEnumTone("paid", sampleEntity.ui.fields["status"]?.format)).toBe(
      "success",
    );
    expect(
      formatEntityValue(null, {
        as: "ref",
        to: "project",
        empty: "No project",
      }),
    ).toBe("No project");
    expect(
      formatEntityValue(
        "p1",
        { as: "ref", to: "project" },
        {},
        { resolveRefLabel: (ref, id) => `${ref}:${id}` },
      ),
    ).toBe("project:p1");
  });

  it("resolves single and composite entity keys and record paths", () => {
    expect(getEntityKey(sampleEntity, { id: "o-1" })).toBe("o-1");
    expect(getEntityRecordPath(sampleEntity, { id: "a/b" })).toBe(
      "/orders/a%2Fb",
    );
    const composite = {
      key: {
        fields: ["date", "siteId"] as [string, ...string[]],
        encode: (row: Readonly<Record<string, unknown>>) =>
          `${row["date"]}_${row["siteId"]}`,
      },
    };
    expect(getEntityKey(composite, { date: "2027-01-01", siteId: "s1" })).toBe(
      "2027-01-01_s1",
    );
  });

  it("derives table columns, mobile slots, sortBy values, and non-column search text", () => {
    expect(resolveTableColumns(sampleEntity.ui.table)).toEqual([
      { key: "vendor", defaultHidden: false },
      { key: "totalCents", defaultHidden: false },
      { key: "items.count", defaultHidden: false },
      { key: "status", defaultHidden: false },
      { key: "date", defaultHidden: true },
    ]);
    expect(resolveMobileSlot(sampleEntity.ui.table, "vendor")).toBe("title");
    expect(resolveMobileSlot(sampleEntity.ui.table, "status")).toBe("status");
    expect(resolveMobileSlot(sampleEntity.ui.table, "totalCents")).toBe(
      "value",
    );
    expect(resolveMobileSlot(sampleEntity.ui.table, "items.count")).toBe(
      "meta",
    );
    expect(parseRelationshipCountColumn("items.count")).toBe("items");
    expect(parseRelationshipCountColumn("vendor")).toBeUndefined();

    const usdRow = {
      id: "1",
      vendor: "CloudCo",
      notes: "hidden-searchable-note",
      currency: "USD",
      totalCents: 10000,
    };
    expect(resolveColumnValueType(sampleEntity, "totalCents")).toBe("number");
    expect(resolveColumnSortValue(sampleEntity, usdRow, "totalCents")).toBe(
      14000,
    );
    expect(
      resolveColumnSortValue(sampleEntity, usdRow, "items.count", (rel) =>
        rel === "items" ? 7 : undefined,
      ),
    ).toBe(7);
    expect(buildEntitySearchText(sampleEntity, usdRow)).toContain(
      "hidden-searchable-note",
    );
  });

  it("derives shared navigation items across entities and plain nodes filtered by audience", () => {
    const opsNode: NodeLike<Viewer, "ops"> = {
      ref: "ops",
      title: "Ops",
      path: "/ops",
      audience: ["staff", "guest"],
      keywords: ["uptime"],
    };
    const staffNav = deriveNavigationItems({
      entities: [sampleEntity],
      nodes: [opsNode],
      viewer: { id: "u1", group: "staff" },
      matchesAudience,
    });
    expect(staffNav.map((item) => item.ref)).toEqual(["order", "ops"]);

    const guestNav = deriveNavigationItems({
      entities: [sampleEntity],
      nodes: [opsNode],
      viewer: { id: "u2", group: "guest" },
      matchesAudience,
    });
    expect(guestNav.map((item) => item.ref)).toEqual(["ops"]);
  });

  it("guards afterSave retries so create is never called twice after a post-save failure", async () => {
    const guard = createAfterSaveGuard<{ id: string }>();
    const create = vi.fn(async () => ({ id: "row-1" }));
    const step1 = vi.fn(async () => undefined);
    let attempts = 0;
    const step2 = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("Upload failed");
    });

    await expect(
      guard.run({
        create,
        steps: [
          { id: "s1", fn: step1 },
          { id: "s2", fn: step2 },
        ],
      }),
    ).rejects.toThrow("Upload failed");

    expect(create).toHaveBeenCalledTimes(1);
    expect(step1).toHaveBeenCalledTimes(1);
    expect(step2).toHaveBeenCalledTimes(1);
    expect(guard.getSavedRow()).toEqual({ id: "row-1" });

    // Retry: create and completed step1 are NOT re-run; failed step2 runs with saved row.
    const result = await guard.run({
      create,
      steps: [
        { id: "s1", fn: step1 },
        { id: "s2", fn: step2 },
      ],
    });
    expect(result).toEqual({ id: "row-1" });
    expect(create).toHaveBeenCalledTimes(1);
    expect(step1).toHaveBeenCalledTimes(1);
    expect(step2).toHaveBeenCalledTimes(2);
    expect(step2).toHaveBeenLastCalledWith({ id: "row-1" });
    expect(guard.getSavedRow()).toBeNull();
  });

  it("syncs edits via onRetryExisting on afterSave retry without calling create again", async () => {
    const guard = createAfterSaveGuard<{ id: string; name: string }>();
    const create = vi.fn(async () => ({ id: "row-1", name: "One" }));
    const onRetryExisting = vi.fn(async (existing: { id: string }) => ({
      id: existing.id,
      name: "Two",
    }));
    let attempts = 0;
    const afterSave = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("Upload failed");
    });

    await expect(
      guard.run({
        create,
        onRetryExisting,
        steps: [{ id: "upload", fn: afterSave }],
      }),
    ).rejects.toThrow("Upload failed");
    expect(create).toHaveBeenCalledTimes(1);
    expect(onRetryExisting).not.toHaveBeenCalled();

    const finalRow = await guard.run({
      create,
      onRetryExisting,
      steps: [{ id: "upload", fn: afterSave }],
    });
    expect(create).toHaveBeenCalledTimes(1);
    expect(onRetryExisting).toHaveBeenCalledTimes(1);
    expect(afterSave).toHaveBeenLastCalledWith({ id: "row-1", name: "Two" });
    expect(finalRow).toEqual({ id: "row-1", name: "Two" });
  });

  it("excludes hidden fields from search text, resolves custom record.path hrefs, and serializes keys deterministically", () => {
    const entityWithHidden: EntityLike<Viewer, "order"> = {
      ...sampleEntity,
      ui: {
        ...sampleEntity.ui,
        fields: {
          ...sampleEntity.ui.fields,
          notes: {
            label: "Notes",
            visible: (v) => v.group === "staff",
          },
        },
      },
    };
    const row = { id: "1", vendor: "CloudCo", notes: "top-secret-value" };
    expect(
      buildEntitySearchText(entityWithHidden, row, {
        viewer: { id: "s1", group: "staff" },
      }),
    ).toContain("top-secret-value");
    expect(
      buildEntitySearchText(entityWithHidden, row, {
        viewer: { id: "g1", group: "guest" },
      }),
    ).not.toContain("top-secret-value");

    expect(
      resolveNodeRecordHref(
        {
          path: "/projects",
          record: { path: (r: { key: string }) => `/projects/${r.key}/issues` },
        },
        "p1",
        { key: "ENG" },
        "?via=x",
      ),
    ).toBe("/projects/ENG/issues?via=x");
    expect(serializeKeyPart({ b: 2, a: 1 })).toBe(
      serializeKeyPart({ a: 1, b: 2 }),
    );
  });
});
