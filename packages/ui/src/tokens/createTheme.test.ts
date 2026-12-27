import { describe, expect, it } from "vitest";
import { contrastRatio } from "./contrast";
import { createTheme } from "./createTheme";
import { resolveTheme, themePresets } from "./presets";
import { createShadow } from "./shadows";
import { themePresetNames, type Theme } from "./theme";

const accents = [
  "#1F4FD8",
  "#0F766E",
  "#FFD400",
  "#FF00AA",
  "#777777",
  "#000000",
  "#FFFFFF",
];

describe("createTheme", () => {
  it("merges each group and leaves the base untouched", () => {
    const before = structuredClone(themePresets.warmLight);
    const theme = createTheme("warmLight", {
      name: "acme",
      colors: { canvas: "#FAFAFA", accent: "#0F766E" },
      radii: { md: 0 },
      spacing: { lg: 20 },
      typography: { body: { fontSize: 17 } },
      elevation: { raised: "none" },
    });
    expect(themePresets.warmLight).toEqual(before);
    expect(theme).toMatchObject({
      name: "acme",
      scheme: "light",
      headingFont: "serif",
      radii: { ...before.radii, md: 0 },
      spacing: { ...before.spacing, lg: 20 },
      elevation: { ...before.elevation, raised: "none" },
    });
    expect(theme.typography).toEqual({
      ...before.typography,
      body: { ...before.typography.body, fontSize: 17 },
    });
    expect(theme.colors.canvas).toBe("#FAFAFA");
    expect(theme.colors.text).toBe(before.colors.text);
  });

  it("keeps base values for missing and undefined overrides", () => {
    const base = themePresets.midnight;
    const theme = createTheme("midnight", {
      colors: { accent: undefined },
      radii: { sm: undefined },
    });
    expect(theme.colors).toEqual(base.colors);
    expect(theme.radii).toEqual(base.radii);
  });

  it("extends a custom theme", () => {
    const brand = createTheme("midnight", { radii: { md: 0 } });
    const next = createTheme(brand, { radii: { lg: 0 } });
    expect(next.radii).toMatchObject({ md: 0, lg: 0 });
    expect(brand.radii.lg).toBe(themePresets.midnight.radii.lg);
  });

  describe.each(themePresetNames)("from %s", (name) => {
    it.each(accents)("derives readable tokens from %s", (accent) => {
      const { colors } = createTheme(name, { colors: { accent } });
      expect(colors.accent).toBe(accent);
      for (const fill of ["accent", "accentHover", "accentPressed"] as const)
        expect(
          contrastRatio(colors.onAccent, colors[fill]),
          fill,
        ).toBeGreaterThanOrEqual(4.5);
      for (const surface of ["canvas", "surface", "accentSoft"] as const)
        expect(
          contrastRatio(colors.accentText, colors[surface]),
          surface,
        ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(colors.focusRing, colors.surface),
      ).toBeGreaterThanOrEqual(3);
      expect(
        new Set([colors.accent, colors.accentHover, colors.accentPressed]).size,
      ).toBe(3);
    });
  });

  it("never replaces a token the caller set", () => {
    const given = {
      accent: "#0F766E",
      accentHover: "#111111",
      accentPressed: "#222222",
      onAccent: "#EEEEEE",
      accentSoft: "#DDDDDD",
      accentText: "#333333",
      focusRing: "#444444",
    };
    expect(createTheme("executiveLight", { colors: given }).colors).toEqual({
      ...themePresets.executiveLight.colors,
      ...given,
    });
  });

  it("only repairs what a lone related token makes unreadable", () => {
    const base = themePresets.executiveLight.colors;
    const { colors } = createTheme("executiveLight", {
      colors: { accentHover: "#FFE680", accentSoft: "#8FA8E8" },
    });
    expect(colors.accent).toBe(base.accent);
    expect(colors.accentPressed).toBe(base.accentPressed);
    expect(colors.focusRing).toBe(base.focusRing);
    expect(
      contrastRatio(colors.accentText, colors.accentSoft),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("rejects an accent it cannot derive from", () => {
    expect(() =>
      createTheme("executiveLight", { colors: { accent: "teal" } }),
    ).toThrow('"accent" must be a #RRGGBB color');
  });

  describe("recipes", () => {
    it("starts every preset from the same regular look", () => {
      for (const name of themePresetNames)
        expect(themePresets[name]).toMatchObject({
          fonts: {},
          density: "regular",
          borders: { width: 1, strongWidth: 2 },
        });
    });

    it("merges fonts, density, borders and shadows without touching the base", () => {
      const before = structuredClone(themePresets.executiveLight);
      const md = createShadow({
        color: "#102030",
        opacity: 0.2,
        y: 6,
        blur: 10,
      });
      const first = createTheme("executiveLight", {
        fonts: { sans: "Inter" },
        density: "compact",
        borders: { width: 2 },
        shadows: { md },
      });
      const second = createTheme(first, {
        fonts: { mono: "Fira Code", sans: undefined },
        borders: { strongWidth: 4 },
      });
      expect(themePresets.executiveLight).toEqual(before);
      expect(first.fonts).toEqual({ sans: "Inter" });
      expect(second).toMatchObject({
        fonts: { sans: "Inter", mono: "Fira Code" },
        density: "compact",
        borders: { width: 2, strongWidth: 4 },
        shadows: { ...before.shadows, md },
      });
    });

    it("writes one shadow for web and native", () => {
      expect(
        createShadow({ color: "#102030", opacity: 0.2, x: 2, y: 6, blur: 10 }),
      ).toEqual({
        boxShadow: "2px 6px 10px rgba(16, 32, 48, 0.2)",
        shadowColor: "#102030",
        shadowOffset: { width: 2, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
        elevation: 3,
      });
    });

    it("keeps the older elevation values and shadows in step", () => {
      const css = createTheme("midnight", { elevation: { overlay: "none" } });
      expect(css.shadows.lg).toEqual({ boxShadow: "none" });
      expect(css.shadows.sm).toBe(themePresets.midnight.shadows.sm);

      const sm = createShadow({ color: "#000000", opacity: 1, y: 2, blur: 0 });
      const both = createTheme("midnight", {
        elevation: { raised: "none" },
        shadows: { sm },
      });
      expect(both.shadows.sm).toBe(sm);
      expect(both.elevation.raised).toBe(sm.boxShadow);
    });

    it("layers component styles slot by slot", () => {
      const base = createTheme("executiveLight", {
        components: {
          Button: { root: { borderRadius: 99 }, label: { fontSize: 15 } },
          Card: { root: { borderWidth: 0 } },
        },
      });
      const before = structuredClone(base.components);
      const next = createTheme(base, {
        components: {
          Button: { root: { minHeight: 60 }, label: undefined },
          Badge: { root: { borderRadius: 0 } },
        },
      });
      expect(base.components).toEqual(before);
      expect(next.components).toEqual({
        Button: {
          root: [{ borderRadius: 99 }, { minHeight: 60 }],
          label: { fontSize: 15 },
        },
        Card: { root: { borderWidth: 0 } },
        Badge: { root: { borderRadius: 0 } },
      });
    });

    it("lets a child's shorthand clear its base's narrower values", () => {
      const base = createTheme("executiveLight", {
        components: {
          Card: { root: { paddingHorizontal: 20, paddingTop: 4, opacity: 1 } },
          Button: { root: { borderTopLeftRadius: 9 } },
        },
      });
      const child = createTheme(base, {
        components: {
          Card: { root: { padding: 8 } },
          Button: { root: { borderRadius: 2 } },
        },
      });
      const grandchild = createTheme(child, {
        components: { Card: { root: { paddingLeft: 3 } } },
      });
      expect(child.components).toEqual({
        Card: { root: [{ opacity: 1 }, { padding: 8 }] },
        Button: { root: [{}, { borderRadius: 2 }] },
      });
      expect(grandchild.components?.Card?.root).toEqual([
        [{ opacity: 1 }, { padding: 8 }],
        { paddingLeft: 3 },
      ]);
    });

    it("completes a theme written before recipes existed", () => {
      const { fonts, density, borders, shadows, ...older } =
        themePresets.warmDark;
      const theme: Theme = older;
      expect(resolveTheme(theme)).toMatchObject({
        name: "warmDark",
        fonts: {},
        density: "regular",
        borders: { width: 1, strongWidth: 2 },
        shadows: {
          sm: { boxShadow: theme.elevation.raised },
          lg: { boxShadow: theme.elevation.overlay },
        },
      });
      expect(createTheme(theme, { density: "spacious" }).density).toBe(
        "spacious",
      );
    });
  });
});

describe("recipes that follow the finished theme", () => {
  it("gives a components function the final tokens and keeps the base's own", () => {
    const base = createTheme("executiveLight", {
      components: { Card: { root: { borderWidth: 3 } } },
    });
    const theme = createTheme(base, {
      colors: { accent: "#0F766E" },
      components: ({ colors }) => ({
        Button: { primary: { borderColor: colors.accent } },
      }),
    });
    expect(theme.components).toMatchObject({
      Card: { root: { borderWidth: 3 } },
      Button: { primary: { borderColor: "#0F766E" } },
    });
  });

  it("starts a region from a preset, with this theme's accent", () => {
    const { regions } = createTheme("executiveLight", {
      colors: { accent: "#0F766E" },
      regions: { menu: { base: "midnight", colors: { surface: "#101418" } } },
    });
    expect(regions?.menu?.scheme).toBe("dark");
    expect(regions?.menu?.colors).toMatchObject({
      accent: "#0F766E",
      surface: "#101418",
      text: themePresets.midnight.colors.text,
    });
    expect(regions?.topBar).toBeUndefined();
  });

  it("builds on an inherited region", () => {
    const base = createTheme("executiveLight", {
      regions: { menu: { base: "midnight" } },
    });
    const { regions } = createTheme(base, {
      regions: { menu: { colors: { surface: "#101418" } } },
    });
    expect(regions?.menu?.scheme).toBe("dark");
    expect(regions?.menu?.colors.surface).toBe("#101418");
  });

  it("passes a new accent on to inherited regions", () => {
    const base = createTheme("executiveLight", {
      regions: { menu: { base: "midnight" } },
    });
    const { regions, colors } = createTheme(base, {
      colors: { accent: "#0F766E" },
    });
    expect(colors.accent).toBe("#0F766E");
    expect(regions?.menu?.colors).toMatchObject({
      accent: "#0F766E",
      surface: base.regions?.menu?.colors.surface,
    });
    expect(regions?.menu?.colors.accentHover).not.toBe(
      base.regions?.menu?.colors.accentHover,
    );
    expect(createTheme(base, { density: "dense" }).regions).toEqual(
      base.regions,
    );
  });

  it("fills text variants a hand-written theme leaves out", () => {
    const { control, ...typography } = themePresets.executiveLight.typography;
    const old = { ...themePresets.executiveLight, typography } as Theme;
    expect(resolveTheme(old).typography.control).toEqual(control);
  });

  it("writes a solid shadow as a plain color", () => {
    const shadow = createShadow({
      color: "#111111",
      opacity: 1,
      x: 4,
      y: 4,
      blur: 0,
    });
    expect(shadow).toMatchObject({
      boxShadow: "4px 4px 0px #111111",
      shadowRadius: 0,
      elevation: 0,
    });
  });
});
