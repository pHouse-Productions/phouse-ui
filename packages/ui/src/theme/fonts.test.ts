import { StyleSheet, type StyleProp, type TextStyle } from "react-native";
import { describe, expect, it } from "vitest";
import { createTheme } from "../tokens/createTheme";
import { applyFont, getFontStyle, pickFace, resolveFonts } from "./fonts";

const theme = createTheme("executiveLight", {
  fonts: {
    sans: { "400": "Jakarta_400", "600": "Jakarta_600", "700": "Jakarta_700" },
    heading: { "500": "Newsreader_500" },
    mono: "Menlo",
    numeric: { "400": "Mono_400", "700": "Mono_700" },
  },
});
const plain = createTheme("executiveLight", {});
const flat = (style: StyleProp<TextStyle>) => StyleSheet.flatten(style) ?? {};
const firstName = (style: { fontFamily?: string }) =>
  style.fontFamily?.split(",")[0];

describe("getFontStyle", () => {
  it.each([
    ["400", "Jakarta_400"],
    ["600", "Jakarta_600"],
    ["bold", "Jakarta_700"],
    ["900", "Jakarta_700"],
    // 500 is as far from 400 as from 600. The heavier name wins.
    ["500", "Jakarta_600"],
    [undefined, "Jakarta_400"],
  ] as const)("maps weight %s to %s without a fake bold", (weight, name) => {
    const style = getFontStyle(theme, "sans", weight);
    expect(firstName(style)).toBe(name);
    expect(style.fontWeight).toBe("normal");
  });

  it("keeps a readable fallback after the loaded name on web", () => {
    expect(getFontStyle(theme, "sans").fontFamily).toMatch(
      /^Jakarta_400, system-ui/,
    );
  });

  it("keeps the weight for a family with one name", () => {
    expect(getFontStyle(theme, "mono", "700")).toEqual({
      fontFamily: "Menlo",
      fontWeight: "700",
    });
  });

  it("uses the platform's face when a theme names none", () => {
    expect(getFontStyle(plain, "sans", "600")).toMatchObject({
      fontFamily: expect.stringContaining("system-ui"),
      fontWeight: "600",
    });
    expect(getFontStyle(plain, "mono").fontFamily).toContain("monospace");
  });

  it("falls back to sans for a heading or numbers without their own font", () => {
    const sansOnly = createTheme("executiveLight", {
      fonts: { sans: { "400": "Only_400" } },
    });
    expect(firstName(getFontStyle(sansOnly, "heading"))).toBe("Only_400");
    expect(firstName(getFontStyle(sansOnly, "numeric"))).toBe("Only_400");
  });
});

describe("applyFont", () => {
  it("follows the weight a slot style ends up with", () => {
    const style = flat(
      applyFont(theme, [{ fontWeight: "400" }, { fontWeight: "700" }], "sans"),
    );
    expect(firstName(style)).toBe("Jakarta_700");
    expect(style.fontWeight).toBe("normal");
  });

  it("reads a face name as a face, at the style's weight", () => {
    const style = flat(
      applyFont(theme, { fontFamily: "numeric", fontWeight: "700" }, "sans"),
    );
    expect(firstName(style)).toBe("Mono_700");
  });

  it("never thickens an exact loaded name", () => {
    const { heading } = resolveFonts(theme);
    expect(
      flat(
        applyFont(theme, { fontFamily: heading, fontWeight: "700" }, "sans"),
      ),
    ).toEqual({ fontFamily: heading, fontWeight: "normal" });
  });

  it("leaves an unknown family alone", () => {
    const style = { fontFamily: "Papyrus", fontWeight: "700" } as const;
    expect(flat(applyFont(theme, style, "sans"))).toEqual(style);
  });
});

it("uses the numeric face for tabular text only when a theme has one", () => {
  expect(pickFace(theme, "sans", true)).toBe("numeric");
  expect(pickFace(theme, "sans", false)).toBe("sans");
  expect(pickFace(plain, "sans", true)).toBe("sans");
});
