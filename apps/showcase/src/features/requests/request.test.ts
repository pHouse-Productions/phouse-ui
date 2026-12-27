// @vitest-environment happy-dom
import { validateDraft } from "@phouse/ui/components/recordFormModel";
import { describe, expect, it } from "vitest";
import {
  newRequestFields,
  NewRequestSchema,
  Request,
  RequestSchema,
} from "./request";
import { requests } from "./requestData";

describe("sample requests", () => {
  it("match the schema and have unique ids", () => {
    for (const request of requests)
      expect(RequestSchema.safeParse(request).success, request.id).toBe(true);
    expect(new Set(requests.map(({ id }) => id)).size).toBe(requests.length);
  });

  it("only use reserved example addresses", () => {
    for (const { approver } of requests)
      expect(approver).toMatch(/@example\.com$/);
  });
});

describe("new request form", () => {
  it("creates a valid request from form text", () => {
    const result = validateDraft(NewRequestSchema, newRequestFields, {
      title: "Temporary power",
      site: "Mill Row Clinic",
      amount: "4,800",
      neededBy: "2026-04-02",
      approver: "approvals@example.com",
      urgent: true,
    });
    if (!result.success) throw new Error("Expected a valid request.");
    const request = Request.create(result.data, 2099);
    expect(RequestSchema.parse(request)).toMatchObject({
      id: "PR-2099",
      amount: 4800,
      status: "review",
    });
  });
});

describe("Request.summarize", () => {
  it("counts only open requests past their date as overdue", () => {
    const [first] = requests;
    if (!first) throw new Error("Expected sample requests.");
    const late = { ...first, neededBy: "2026-01-01", amount: 100 };
    const summary = Request.summarize([
      { ...late, status: "review" },
      { ...late, status: "approved" },
      { ...late, status: "hold", neededBy: "2026-05-01" },
    ]);
    expect(summary).toMatchObject({
      openCount: 2,
      openValue: 200,
      approvedValue: 100,
      overdueCount: 1,
      nextDue: "May 1, 2026",
    });
  });
});
