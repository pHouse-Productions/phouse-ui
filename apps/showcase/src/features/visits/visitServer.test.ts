// @vitest-environment happy-dom
import type { ServerTableRequest } from "@phouse/app-kit";
import { describe, expect, it } from "vitest";
import { createVisitServer } from "./visitServer";

const request = (
  more: Partial<ServerTableRequest> = {},
): ServerTableRequest => ({
  search: "",
  sort: null,
  filters: {},
  cursor: null,
  page: 1,
  pageSize: 20,
  signal: new AbortController().signal,
  ...more,
});

describe("the made-up visit server", () => {
  it("pages through every visit once", async () => {
    const server = createVisitServer({ latency: 0 });
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const page = await server.listVisits(request({ cursor }));
      seen.push(...page.rows.map(({ id }) => id));
      cursor = page.nextCursor ?? null;
    } while (cursor !== null);
    expect(seen).toHaveLength(46);
    expect(new Set(seen).size).toBe(46);
  });

  it("combines the search, filters and sort", async () => {
    const server = createVisitServer({ latency: 0 });
    const { rows, totalCount } = await server.listVisits(
      request({
        search: "boiler",
        filters: { date: ["2026-03-16.."], status: ["confirmed", "requested"] },
        sort: { key: "date", direction: "desc" },
      }),
    );
    expect(totalCount).toBe(rows.length);
    expect(rows.length).toBeGreaterThan(1);
    expect(rows.every(({ purpose }) => purpose === "Boiler service")).toBe(
      true,
    );
    const dates = rows.map(({ date }) => date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(dates.at(-1)! >= "2026-03-16").toBe(true);
  });

  it("fails once when asked to", async () => {
    const server = createVisitServer({ latency: 0 });
    server.failNextList();
    await expect(server.listVisits(request())).rejects.toThrow(
      "did not answer",
    );
    await expect(server.listVisits(request())).resolves.toBeDefined();
  });

  it("stops a cancelled search", async () => {
    const server = createVisitServer({ latency: 5 });
    const controller = new AbortController();
    const search = server.findCrew({ search: "b", signal: controller.signal });
    controller.abort();
    await expect(search).rejects.toThrow("cancelled");
  });
});
