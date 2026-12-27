import { describe, expect, it } from "vitest";
import { contrastRatio } from "./contrast";
import { defaultThemePreset, themePresets } from "./presets";
import {
  colorTokenNames,
  themePresetNames,
  ThemePresetNameSchema,
  type ColorToken,
} from "./theme";

const readablePairs: [ColorToken, ColorToken][] = [
  ...(["text", "textMuted", "textSubtle"] as const).flatMap((ink) =>
    (["canvas", "surface", "surfaceRaised", "surfaceSubtle"] as const).map(
      (surface): [ColorToken, ColorToken] => [ink, surface],
    ),
  ),
  ["textInverse", "text"],
  ["onAccent", "accent"],
  ["onAccent", "accentHover"],
  ["onAccent", "accentPressed"],
  ["onDanger", "danger"],
  ["onDanger", "dangerHover"],
  ["onDanger", "dangerPressed"],
  ...(["accentText", "successText", "warningText", "dangerText"] as const).map(
    (ink): [ColorToken, ColorToken] => [ink, "surface"],
  ),
  ["accentText", "accentSoft"],
  ["successText", "successSoft"],
  ["warningText", "warningSoft"],
  ["dangerText", "dangerSoft"],
];

const visiblePairs: [ColorToken, ColorToken][] = [
  ["controlBorder", "surface"],
  ["controlBorder", "surfaceRaised"],
  ["focusRing", "surface"],
  ["focusRing", "canvas"],
  ["success", "surface"],
  ["warning", "surface"],
  ["danger", "surface"],
];

describe("theme presets", () => {
  it("ships the five named presets with Executive light as the default", () => {
    expect(Object.keys(themePresets)).toEqual([...themePresetNames]);
    expect(defaultThemePreset).toBe("executiveLight");
    expect(ThemePresetNameSchema.safeParse("neon").success).toBe(false);
  });

  describe.each(themePresetNames)("%s", (name) => {
    const theme = themePresets[name];

    it("defines exactly the semantic token contract", () => {
      expect(theme.name).toBe(name);
      expect(Object.keys(theme.colors).sort()).toEqual(
        [...colorTokenNames].sort(),
      );
    });

    it("uses valid color formats", () => {
      for (const token of colorTokenNames)
        expect(theme.colors[token], token).toMatch(
          token === "overlay"
            ? /^rgba\(\d{1,3}, \d{1,3}, \d{1,3}, 0\.\d+\)$/
            : /^#[0-9A-F]{6}$/,
        );
    });

    it.each(readablePairs)("%s on %s reads at 4.5:1", (ink, surface) => {
      expect(
        contrastRatio(theme.colors[ink], theme.colors[surface]),
      ).toBeGreaterThanOrEqual(4.5);
    });

    it.each(visiblePairs)("%s on %s is visible at 3:1", (mark, surface) => {
      expect(
        contrastRatio(theme.colors[mark], theme.colors[surface]),
      ).toBeGreaterThanOrEqual(3);
    });
  });
});
