// @vitest-environment happy-dom
import type { ServerTableRequest } from "@phouse/app-kit";
import { describe, expect, it } from "vitest";
import { workOrderFacets } from "./workOrder";
import { createWorkOrderServer } from "./workOrderServer";

const request = (
  more: Partial<ServerTableRequest> = {},
): ServerTableRequest => ({
  search: "",
  sort: { key: "due", direction: "asc" },
  filters: {},
  cursor: null,
  page: 1,
  pageSize: 100,
  signal: new AbortController().signal,
  ...more,
});

describe("the made-up work order server", () => {
  it("has enough different records to scroll through", async () => {
    const { rows } = await createWorkOrderServer({ latency: 0 }).list(
      request(),
    );
    expect(rows.length).toBeGreaterThanOrEqual(25);
    expect(new Set(rows.map(({ id }) => id)).size).toBe(rows.length);
    expect(new Set(rows.map(({ site }) => site)).size).toBeGreaterThan(4);
  });

  it("filters by status and sorts by due date", async () => {
    const { rows, totalCount } = await createWorkOrderServer({
      latency: 0,
    }).list(request({ filters: { status: ["waiting"] } }));
    expect(totalCount).toBe(rows.length);
    expect(new Set(rows.map(({ status }) => status))).toEqual(
      new Set(["waiting"]),
    );
    const dates = rows.map(({ due }) => due);
    expect(dates).toEqual([...dates].sort());
  });

  it("has an icon on every filter", () => {
    expect(workOrderFacets.filter(({ icon }) => !icon)).toEqual([]);
  });
});
