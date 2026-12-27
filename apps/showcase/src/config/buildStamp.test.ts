import { describe, expect, it } from "vitest";
import { describeBuild } from "./buildStamp";

describe("describeBuild", () => {
  it("shows the commit and the time, the same in every time zone", () => {
    expect(
      describeBuild({ commit: "18ce96e", builtAt: "2026-12-26T19:04:09.000Z" }),
    ).toBe("18ce96e · Dec 26, 19:04 UTC");
  });

  it("says so when nothing was recorded", () => {
    expect(describeBuild({ commit: undefined })).toBe("Development build");
  });
});
