import { contrastRatio } from "@phouse/ui/tokens/contrast";
import { themePresets } from "@phouse/ui/tokens/presets";
import { describe, expect, it } from "vitest";
import {
  applyCustomization,
  applySkin,
  editAccent,
  getAccentError,
  getThemeSnippet,
  noCustomization,
  withSystemFonts,
} from "./customTheme";
import { radiusFeels, skinNames, skins } from "./skins";

describe("custom theme builder", () => {
  it("offers ten skins with their own names and accents", () => {
    const all = Object.values(skins);
    expect(all).toHaveLength(10);
    expect(new Set(all.map(({ label }) => label)).size).toBe(10);
    expect(new Set(all.map(({ look }) => look.colors?.accent)).size).toBe(10);
  });

  it("uses the preset itself until something changes", () => {
    expect(applyCustomization("midnight", noCustomization)).toBe("midnight");
  });

  it("applies a valid accent and keeps it while the text is invalid", () => {
    const valid = editAccent(noCustomization, " #0f766e ");
    expect(valid.accent).toBe("#0F766E");
    expect(getAccentError(valid)).toBeUndefined();

    const editing = editAccent(valid, "#0f7");
    expect(editing.accent).toBe("#0F766E");
    expect(getAccentError(editing)).toBe("Enter # and 6 digits, like #0F766E");
    expect(applyCustomization("warmLight", editing)).toMatchObject({
      name: "custom",
      colors: { accent: "#0F766E" },
    });
  });

  it("shows only the overrides in use", () => {
    expect(
      getThemeSnippet("executiveDark", {
        ...noCustomization,
        accent: "#0F766E",
        radius: "sharp",
      }),
    ).toBe(
      [
        'const brandTheme = createTheme("executiveDark", {',
        '  colors: { accent: "#0F766E" },',
        "  radii: { sm: 0, md: 0, lg: 0, xl: 0 },",
        "});",
        "<UIProvider preset={brandTheme}>{app}</UIProvider>",
      ].join("\n"),
    );
  });

  it("adds density and border weight", () => {
    expect(
      applyCustomization("midnight", {
        ...noCustomization,
        density: "spacious",
        borderWeight: "bold",
      }),
    ).toMatchObject({
      density: "spacious",
      borders: { width: 2, strongWidth: 3 },
    });
  });

  describe.each(skinNames)("%s", (name) => {
    it("uses its own base and look, whatever preset is saved", () => {
      const { base, label, look } = skins[name];
      const theme = applyCustomization("midnight", applySkin(name));
      expect(theme).toMatchObject({
        label,
        scheme: themePresets[base].scheme,
        colors: { accent: look.colors?.accent },
        density: look.density ?? "regular",
        fonts: look.fonts ?? {},
        radii: look.radii ?? {},
      });
    });

    it("still takes the person's own accent and corners", () => {
      const adjusted = editAccent(applySkin(name), "#7B3F8C");
      const radius = adjusted.radius === "sharp" ? "soft" : "sharp";
      const theme = applyCustomization("midnight", { ...adjusted, radius });
      if (typeof theme === "string") throw new Error("A skin makes a theme.");
      expect(theme).toMatchObject({
        colors: { accent: "#7B3F8C", canvas: skins[name].look.colors?.canvas },
        radii: radiusFeels[radius],
      });
      const { accent, accentHover, onAccent } = theme.colors;
      for (const fill of [accent, accentHover])
        expect(contrastRatio(onAccent, fill)).toBeGreaterThanOrEqual(4.5);
    });
  });

  it("falls back to system fonts and keeps the rest of a theme", () => {
    const theme = applyCustomization("midnight", applySkin("printEditorial"));
    expect(withSystemFonts(theme)).toMatchObject({
      fonts: {},
      headingFont: "serif",
      radii: { md: 0 },
    });
    expect(withSystemFonts("midnight")).toBe("midnight");
  });

  it("writes a skin out as code that fits the box", () => {
    const snippet = getThemeSnippet("midnight", applySkin("neoBrutalistInk"));
    expect(snippet).toContain('createTheme("warmLight", {');
    expect(snippet).toContain("  borders: { width: 2.5, strongWidth: 4 },");
    expect(snippet).toContain('900: "Archivo_900Black"');
    // The recipe is a function of the tokens, so the code shows its result.
    expect(snippet).toContain("  components: {\n    AiChatPanel: {");
    expect(snippet).not.toContain("undefined");
  });
});
