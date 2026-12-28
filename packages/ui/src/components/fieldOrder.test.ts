import { describe, expect, it } from "vitest";
import { getDependentNames, orderFieldsByDependency } from "./fieldOrder";

const names = (fields: readonly { name: string }[]) =>
  fields.map(({ name }) => name);

describe("field order", () => {
  it("moves dependents behind their parents and keeps the rest in place", () => {
    const fields = [
      { name: "contact", after: "site" },
      { name: "title" },
      { name: "site", after: ["client", "missing"] },
      { name: "client" },
    ];
    expect(names(orderFieldsByDependency(fields))).toEqual([
      "client",
      "site",
      "contact",
      "title",
    ]);
    expect(getDependentNames(fields, "client")).toEqual(["site", "contact"]);
    expect(getDependentNames(fields, "contact")).toEqual([]);
  });

  it("ends when fields depend on each other", () => {
    const circle = [
      { name: "a", after: "b" },
      { name: "b", after: "a" },
    ];
    expect(names(orderFieldsByDependency(circle))).toEqual(["b", "a"]);
    expect(getDependentNames(circle, "a")).toEqual(["b"]);
  });
});
