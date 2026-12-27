import { Platform } from "react-native";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createShadow, noShadow } from "../tokens/shadows";
import { getShadowStyle } from "./shadowStyle";

const hard = createShadow({
  color: "#111111",
  opacity: 1,
  x: 4,
  y: 4,
  blur: 0,
});
const soft = createShadow({ color: "#111111", opacity: 0.2, y: 4, blur: 12 });
const on = (os: typeof Platform.OS) =>
  vi.spyOn(Platform, "OS", "get").mockReturnValue(os);

afterEach(() => vi.restoreAllMocks());

describe("getShadowStyle", () => {
  it("draws a solid offset shadow with no blur on web", () => {
    expect(getShadowStyle(hard)).toEqual({
      boxShadow: "4px 4px 0px #111111",
    });
  });

  it("keeps the edge hard on iOS", () => {
    on("ios");
    expect(getShadowStyle(hard)).toMatchObject({
      shadowColor: "#111111",
      shadowOffset: { width: 4, height: 4 },
      shadowOpacity: 1,
      shadowRadius: 0,
    });
  });

  it("uses a real offset shadow on Android, with no blurred depth", () => {
    on("android");
    expect(getShadowStyle(hard)).toEqual({
      boxShadow: "4px 4px 0px #111111",
      elevation: 0,
    });
    expect(getShadowStyle(noShadow)).toEqual({ boxShadow: [], elevation: 0 });
    expect(getShadowStyle(soft)).toMatchObject({ elevation: 2 });
  });
});
