import { describe, expect, it } from "vitest";
import { formatCents, parseCents } from "./money";

describe("money in cents", () => {
  it.each([
    ["1,250.50", 125050],
    ["$ 19.99", 1999],
    // 1.15 * 100 is 114.99999999999999 in floating point.
    ["1.15", 115],
    ["8.2", 820],
    [".5", 50],
    ["7.", 700],
    ["-3", -300],
    ["90071992547409.91", 9007199254740991],
  ])("reads %s as %d cents", (text, cents) => {
    expect(parseCents(text)).toBe(cents);
  });

  it.each(["12,5", "1.234", "abc", ".", "-", "1,23,456", "90071992547409.92"])(
    "does not guess what %s means",
    (text) => expect(parseCents(text)).toBeNaN(),
  );

  it("writes cents back, and leaves blank alone", () => {
    expect(parseCents("  ")).toBeUndefined();
    expect(formatCents(5)).toBe("0.05");
    expect(formatCents(-125050)).toBe("-1250.50");
    expect(formatCents(123456789, { grouped: true })).toBe("1,234,567.89");
    for (const cents of [0, 1, 99, 115, 820, 4035, 9007199254740991])
      expect(parseCents(formatCents(cents))).toBe(cents);
  });
});
