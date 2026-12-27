import type { ThemeComponentStyles } from "@phouse/ui/tokens/componentSlots";
import { contrastRatio, isHexColor } from "@phouse/ui/tokens/contrast";
import type { ColorToken, ResolvedTheme } from "@phouse/ui/tokens/theme";
import { describe, expect, it } from "vitest";
import { fontFaces } from "../../config/fontFaces";
import { skinNames, skins } from "./skins";
import { skinThemes } from "./skinThemes";

const reads = 4.5;
const shows = 3;

/** What the components paint with one theme: slot styles over token colors. */
const paint = (theme: ResolvedTheme) => {
  const components: Readonly<
    Partial<Record<string, Readonly<Record<string, unknown>>>>
  > = theme.components ?? {};
  const value = (name: string, slots: readonly string[], key: string) =>
    slots
      .map((slot): unknown =>
        new Map(Object.entries(components[name]?.[slot] ?? {})).get(key),
      )
      .findLast((style) => style !== undefined);
  return {
    value,
    /** A slot's color, or the token behind it. Clear shows what is below. */
    color: (
      name: keyof ThemeComponentStyles,
      slots: readonly string[],
      key: "color" | "backgroundColor",
      fallback: string,
      below = theme.colors.canvas,
    ) => {
      const found = value(name, slots, key);
      const color = typeof found === "string" ? found : fallback;
      return color === "transparent" ? below : color;
    },
  };
};

const check = (
  pairs: readonly (readonly [string, string, string, number])[],
) => {
  for (const [label, ink, surface, minimum] of pairs)
    expect(
      contrastRatio(ink, surface),
      `${label}: ${ink} on ${surface}`,
    ).toBeGreaterThanOrEqual(minimum);
};

describe.each(skinThemes)("$name contrast", ({ theme }) => {
  const { colors, regions } = theme;
  const { color, value } = paint(theme);
  const pages = [colors.canvas, colors.surface, colors.surfaceRaised];

  it("keeps every token readable", () => {
    for (const palette of [
      colors,
      ...Object.values(regions ?? {}).map((region) => region.colors),
    ]) {
      const pairs: [ColorToken, ColorToken, number][] = [
        ...(["text", "textMuted", "textSubtle"] as const).flatMap((ink) =>
          (
            [
              "canvas",
              "surface",
              "surfaceRaised",
              "surfaceSubtle",
              "surfaceHover",
            ] as const
          ).map((surface): [ColorToken, ColorToken, number] => [
            ink,
            surface,
            reads,
          ]),
        ),
        ["textInverse", "text", reads],
        ["textMuted", "accentSoft", reads],
        ["onAccent", "accent", reads],
        ["onAccent", "accentHover", reads],
        ["onAccent", "accentPressed", reads],
        ["onDanger", "danger", reads],
        ["onDanger", "dangerHover", reads],
        ["onDanger", "dangerPressed", reads],
        ["controlBorder", "surface", shows],
        ["focusRing", "surface", shows],
        ["success", "surface", shows],
        ["warning", "surface", shows],
        ["danger", "surface", shows],
      ];
      check(
        pairs.map(([ink, surface, minimum]) => [
          `${ink} on ${surface}`,
          palette[ink],
          palette[surface],
          minimum,
        ]),
      );
    }
    for (const tone of ["accent", "success", "warning", "danger"] as const)
      check(
        [...pages, colors[`${tone}Soft`]].map((surface) => [
          `${tone}Text`,
          colors[`${tone}Text`],
          surface,
          reads,
        ]),
      );
  });

  it("reads in the side menu, at rest, on hover and when active", () => {
    const menu = regions?.menu?.colors ?? colors;
    const back = color(
      "AppShell",
      ["sidebar"],
      "backgroundColor",
      menu.surface,
    );
    const label = (slots: string[], fallback: string) =>
      color("SideMenu", slots, "color", fallback);
    const item = (slots: string[], fallback: string) =>
      color("SideMenu", slots, "backgroundColor", fallback, back);
    const active = item(["item", "itemActive"], menu.accentSoft);
    const activeLabel = label(
      ["itemLabel", "itemLabelActive"],
      menu.accentText,
    );
    check([
      ["item", label(["itemLabel"], menu.textMuted), back, reads],
      [
        "hovered item",
        label(["itemLabel"], menu.text),
        item(["item", "itemHovered"], menu.surfaceHover),
        reads,
      ],
      ["active item", activeLabel, active, reads],
      [
        "active icon",
        label(["itemIcon", "itemIconActive"], activeLabel),
        active,
        shows,
      ],
      [
        "section title",
        label(["sectionTitle"], menu.textSubtle),
        item(["sectionTitle"], back),
        reads,
      ],
      ["brand and account", menu.text, back, reads],
      ["account detail", menu.textSubtle, back, reads],
      ["focus ring", menu.focusRing, back, shows],
    ]);
  });

  it("reads in the top bar", () => {
    const bar = regions?.topBar?.colors ?? colors;
    const back = color("AppShell", ["topBar"], "backgroundColor", bar.surface);
    const trigger = color(
      "Select",
      ["trigger"],
      "backgroundColor",
      bar.surface,
      back,
    );
    check([
      ["title", color("AppShell", ["title"], "color", bar.text), back, reads],
      ["theme", color("Select", ["value"], "color", bar.text), trigger, reads],
      [
        "next theme",
        bar.text,
        color(
          "IconButton",
          ["root", "outline"],
          "backgroundColor",
          bar.surface,
          back,
        ),
        reads,
      ],
    ]);
  });

  it("reads on every button, in every state", () => {
    const fills = {
      primary: ["onAccent", "accent", "accentHover", "accentPressed"],
      danger: ["onDanger", "danger", "dangerHover", "dangerPressed"],
      secondary: ["text", "surfaceSubtle", "surfaceHover", "surfacePressed"],
      outline: ["text", "surface", "surfaceSubtle", "surfacePressed"],
      ghost: ["text", "canvas", "surfaceHover", "surfacePressed"],
    } as const satisfies Record<string, readonly ColorToken[]>;
    for (const [variant, [ink, ...surfaces]] of Object.entries(fills)) {
      const labelColor = color("Button", ["label"], "color", colors[ink]);
      for (const page of pages) {
        const fill = (slots: string[], fallback: string) =>
          color(
            "Button",
            ["root", variant, ...slots],
            "backgroundColor",
            fallback,
            page,
          );
        const isOpen = variant === "ghost" || variant === "outline";
        check([
          ...surfaces.map(
            (surface) =>
              [
                `${variant} ${surface}`,
                labelColor,
                fill([], colors[surface]),
                reads,
              ] as const,
          ),
          [
            `disabled ${variant}`,
            colors.textSubtle,
            fill(["disabled"], isOpen ? "transparent" : colors.surfaceSubtle),
            reads,
          ],
        ]);
      }
    }
  });

  it("reads in fields, empty, filled, wrong and disabled", () => {
    for (const page of pages) {
      const box = (slots: string[], fallback: string) =>
        color("Input", slots, "backgroundColor", fallback, page);
      const rest = box(["control"], colors.surface);
      const text = color("Input", ["input"], "color", colors.text);
      check([
        ["label", color("Input", ["label"], "color", colors.text), page, reads],
        ["text", text, rest, reads],
        ["placeholder and icon", colors.textSubtle, rest, reads],
        [
          "focused text",
          text,
          box(["control", "controlFocused"], colors.surface),
          reads,
        ],
        [
          "invalid text",
          text,
          box(["control", "controlInvalid"], colors.surface),
          reads,
        ],
        [
          "disabled text",
          colors.textSubtle,
          box(["control", "controlDisabled"], colors.surfaceSubtle),
          reads,
        ],
        ["error", colors.dangerText, page, reads],
      ]);
    }
  });

  it("reads on badges in every tone", () => {
    const tones = {
      neutral: [colors.textMuted, colors.surfaceHover],
      accent: [colors.accentText, colors.accentSoft],
      success: [colors.successText, colors.successSoft],
      warning: [colors.warningText, colors.warningSoft],
      danger: [colors.dangerText, colors.dangerSoft],
    } as const;
    for (const [tone, [ink, soft]] of Object.entries(tones))
      for (const page of pages)
        check([
          [
            `${tone} badge`,
            color("Badge", ["label"], "color", ink),
            color("Badge", ["root", tone], "backgroundColor", soft, page),
            reads,
          ],
        ]);
  });

  it("reads in tables, with stripes, hover and sort arrows", () => {
    const table = color(
      "RecordTable",
      ["surface"],
      "backgroundColor",
      colors.surface,
    );
    const back = (slots: string[], fallback: string) =>
      color("RecordTable", slots, "backgroundColor", fallback, table);
    const header = back(["headerRow"], colors.surfaceSubtle);
    const footer = back(["footer"], colors.surfaceSubtle);
    check([
      // The sort arrow takes the header text's color.
      ...[colors.text, colors.textMuted, colors.textSubtle].map(
        (fallback) =>
          [
            "header and sort arrow",
            color("RecordTable", ["headerText"], "color", fallback),
            header,
            reads,
          ] as const,
      ),
      ["record count", colors.textMuted, footer, reads],
      ...[
        back(["row"], table),
        back(["row", "rowAlternate"], table),
        back(["row", "rowAlternate", "rowHovered"], colors.surfaceSubtle),
        back(["card", "cardAlternate", "cardPressed"], colors.surfaceSubtle),
      ].flatMap((row) =>
        [colors.text, colors.textSubtle, colors.dangerText].map(
          (ink) => ["row", ink, row, reads] as const,
        ),
      ),
    ]);
  });

  it("reads in the assistant", () => {
    const panel = color(
      "AiChatPanel",
      ["root"],
      "backgroundColor",
      colors.surface,
    );
    const back = (slot: string, fallback: string) =>
      color("AiChatPanel", [slot], "backgroundColor", fallback, panel);
    const ink = (slot: string, fallback: string) =>
      color("AiChatPanel", [slot], "color", fallback);
    check([
      ["title", ink("title", colors.text), back("header", panel), reads],
      [
        "description",
        ink("description", colors.textMuted),
        back("header", panel),
        reads,
      ],
      [
        "person",
        ink("userText", colors.text),
        back("userMessage", colors.surfaceSubtle),
        reads,
      ],
      ["assistant", ink("assistantText", colors.text), panel, reads],
      [
        "tool call",
        ink("toolCallLabel", colors.textMuted),
        back("toolCall", colors.surfaceSubtle),
        reads,
      ],
      ["suggestion", colors.text, panel, reads],
    ]);
  });

  it("reads on pills, segments and tabs", () => {
    const track = color(
      "SegmentedControl",
      ["root"],
      "backgroundColor",
      colors.surfaceSubtle,
    );
    const thumb =
      theme.scheme === "light" ? colors.surface : colors.surfacePressed;
    const pill = (slots: string[], fallback: string) =>
      color("FilterPills", slots, "backgroundColor", fallback);
    const chosen = pill(["pill", "pillSelected"], colors.accentSoft);
    check([
      [
        "segment",
        color("SegmentedControl", ["label"], "color", colors.textMuted),
        track,
        reads,
      ],
      [
        "selected segment",
        color(
          "SegmentedControl",
          ["label", "labelSelected"],
          "color",
          colors.text,
        ),
        color(
          "SegmentedControl",
          ["indicator"],
          "backgroundColor",
          thumb,
          track,
        ),
        reads,
      ],
      [
        "pill",
        color("FilterPills", ["label"], "color", colors.textMuted),
        pill(["pill"], "transparent"),
        reads,
      ],
      [
        "pill count",
        color("FilterPills", ["count"], "color", colors.textSubtle),
        pill(["pill"], "transparent"),
        reads,
      ],
      [
        "selected pill",
        color(
          "FilterPills",
          ["label", "labelSelected"],
          "color",
          colors.accentText,
        ),
        chosen,
        reads,
      ],
      [
        "selected pill count",
        color(
          "FilterPills",
          ["count", "countSelected"],
          "color",
          colors.accentText,
        ),
        chosen,
        reads,
      ],
      [
        "selected tab",
        color("Tabs", ["label", "labelSelected"], "color", colors.text),
        color("Tabs", ["tab", "tabSelected"], "backgroundColor", colors.canvas),
        reads,
      ],
    ]);
  });

  it("marks a field's edge when it has no other shape", () => {
    const edge = value("Input", ["control"], "borderBottomWidth");
    if (edge === undefined) return;
    check([["underline", colors.borderStrong, colors.canvas, shows]]);
  });

  it("uses colors contrast can be checked on", () => {
    for (const slots of Object.values(theme.components ?? {}))
      for (const style of Object.values(slots))
        for (const [key, found] of Object.entries(style ?? {}))
          if (key === "color" || key === "backgroundColor")
            expect(
              found === "transparent" || isHexColor(String(found)),
              `${key} ${String(found)}`,
            ).toBe(true);
  });
});

describe("visual worlds", () => {
  const { value: arcade } = paint(themeOf("playfulArcade"));
  const { value: brutal } = paint(themeOf("neoBrutalistInk"));
  const { value: editorial } = paint(themeOf("printEditorial"));
  const { value: cupertino } = paint(themeOf("cupertinoSoft"));

  it("gives every skin its own mix of type, edges, corners and density", () => {
    const traits = skinThemes.map(({ theme }) => {
      const { value } = paint(theme);
      const edge = (name: string, slot: string) =>
        value(name, [slot], "borderWidth") ?? theme.borders.width;
      return JSON.stringify([
        theme.fonts.sans,
        theme.fonts.heading,
        theme.typography.display.fontSize,
        theme.density,
        theme.radii.md,
        edge("Card", "default"),
        edge("Input", "control"),
      ]);
    });
    expect(new Set(traits).size).toBe(skinNames.length);
  });

  it("names only font files the app loads", () => {
    const loaded = new Set<string>(
      Object.values(fontFaces).flatMap((faces) => Object.values(faces)),
    );
    for (const { look } of Object.values(skins))
      for (const font of Object.values(look.fonts ?? {}))
        for (const name of typeof font === "string"
          ? [font]
          : Object.values(font))
          expect(loaded, name).toContain(name);
  });

  it("keeps each world's signature shapes", () => {
    expect(arcade("Button", ["root"], "borderBottomWidth")).toBe(4);
    expect(arcade("Button", ["pressed"], "transform")).toEqual([
      { translateY: 3 },
    ]);
    expect(brutal("Button", ["root"], "boxShadow")).toBe("4px 4px 0px #111111");
    expect(brutal("Button", ["pressed"], "boxShadow")).toBe("none");
    expect(themeOf("neoBrutalistInk").borders.width).toBe(2.5);
    expect(editorial("Input", ["control"], "borderWidth")).toBe(0);
    expect(editorial("Input", ["control"], "borderBottomWidth")).toBe(1);
    expect(cupertino("Input", ["control"], "borderWidth")).toBe(0);
    expect(cupertino("Card", ["default"], "borderWidth")).toBe(0);
    expect(themeOf("swissMonochrome").radii.lg).toBe(0);
    expect(themeOf("jobsiteRugged").regions?.menu?.scheme).toBe("dark");
    expect(themeOf("jobsiteRugged").scheme).toBe("light");
  });
});

function themeOf(name: (typeof skinNames)[number]) {
  const found = skinThemes.find((skin) => skin.name === name);
  if (!found) throw new Error(`No skin named ${name}.`);
  return found.theme;
}
