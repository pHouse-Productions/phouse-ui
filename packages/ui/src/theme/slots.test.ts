// @vitest-environment happy-dom
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { describe, expect, it } from "vitest";
import { padForInsets } from "../platform/useInsets";
import type { SlotStyles } from "../tokens/componentSlots";
import { resolveSlotStyles } from "./slots";

type Slots = { root: ViewStyle; body: ViewStyle };
const flat = (style: StyleProp<ViewStyle>) => StyleSheet.flatten(style);

describe("resolveSlotStyles", () => {
  const base: ViewStyle = { opacity: 0.1, top: 1, left: 1, right: 1 };
  const theme: SlotStyles<Slots> = {
    root: { opacity: 0.2, top: 2, left: 2 },
  };
  const styles: SlotStyles<Slots> = { root: { opacity: 0.3, top: 3 } };

  it("applies base, theme, styles, then style", () => {
    expect(
      flat(
        resolveSlotStyles("root", {
          base,
          theme,
          styles,
          style: { opacity: 0.4 },
        }),
      ),
    ).toEqual({ opacity: 0.4, top: 3, left: 2, right: 1 });
  });

  it("leaves other slots and missing layers alone", () => {
    expect(resolveSlotStyles("body", { base, theme, styles })).toBe(base);
    expect(flat(resolveSlotStyles("root", { theme }))).toEqual(theme.root);
  });

  it("finishes the theme layer before the styles layer starts", () => {
    const layers = {
      theme: {
        root: { opacity: 0.2, top: 2 },
        body: { opacity: 0.3, left: 3 },
      },
      styles: { root: { opacity: 0.4 } },
    };
    expect(
      flat(resolveSlotStyles<Slots, keyof Slots>(["root", "body"], layers)),
    ).toEqual({ opacity: 0.4, top: 2, left: 3 });
    expect(
      flat(resolveSlotStyles<Slots, keyof Slots>(["root", false], layers)),
    ).toEqual({ opacity: 0.4, top: 2 });
  });

  it("lets a later shorthand beat an earlier longhand", () => {
    const result = flat(
      resolveSlotStyles<Slots, "root">("root", {
        base: { paddingHorizontal: 16, paddingTop: 4, borderTopWidth: 1 },
        theme: { root: { padding: 8, borderWidth: 3 } },
        styles: { root: [{ paddingLeft: 2 }, false] },
      }),
    );
    expect(result).toEqual({ padding: 8, borderWidth: 3, paddingLeft: 2 });
  });
});

describe("padForInsets", () => {
  it("adds safe areas to the padding a style ends up with", () => {
    const insets = { top: 10, right: 44, left: 44 };
    expect(
      padForInsets(
        [{ paddingVertical: 4, paddingLeft: 8 }, { padding: 2 }],
        insets,
      ),
    ).toMatchObject({
      paddingTop: 14,
      paddingRight: 46,
      paddingBottom: 4,
      paddingLeft: 52,
    });
  });
});
