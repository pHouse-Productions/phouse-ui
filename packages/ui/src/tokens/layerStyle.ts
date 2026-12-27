import type { StyleProp } from "react-native";

const sides = (prefix: string, suffix = "") =>
  ["Top", "Right", "Bottom", "Left", "Start", "End"].map(
    (side) => `${prefix}${side}${suffix}`,
  );
const boxSides = (prefix: "margin" | "padding") => ({
  [prefix]: [`${prefix}Horizontal`, `${prefix}Vertical`, ...sides(prefix)],
  [`${prefix}Horizontal`]: ["Left", "Right", "Start", "End"].map(
    (side) => prefix + side,
  ),
  [`${prefix}Vertical`]: [`${prefix}Top`, `${prefix}Bottom`],
});

/** The narrower properties each shorthand stands for. */
const longhands: Readonly<Record<string, readonly string[]>> = {
  ...boxSides("margin"),
  ...boxSides("padding"),
  borderWidth: sides("border", "Width"),
  borderColor: sides("border", "Color"),
  borderRadius: ["TopLeft", "TopRight", "BottomLeft", "BottomRight"].map(
    (corner) => `border${corner}Radius`,
  ),
  flex: ["flexGrow", "flexShrink", "flexBasis"],
  gap: ["rowGap", "columnGap"],
  boxShadow: [
    "shadowColor",
    "shadowOffset",
    "shadowOpacity",
    "shadowRadius",
    "elevation",
  ],
};

/**
 * Style properties by name, whatever kind of style this is. It works like
 * `StyleSheet.flatten`, and themes can use it without loading React Native.
 */
const entriesOf = (style: unknown): [string, unknown][] => {
  if (Array.isArray(style)) return style.flatMap(entriesOf);
  return typeof style === "object" && style !== null
    ? Object.entries(style)
    : [];
};

/** `over` on top of `under`, with nothing narrower left showing through. */
export const layerStyle = <Style>(
  under: StyleProp<Style>,
  over: StyleProp<Style>,
): StyleProp<Style> => {
  if (!over) return under;
  if (!under) return over;
  const cleared = new Set(
    entriesOf(over).flatMap(([key]) => longhands[key] ?? []),
  );
  if (cleared.size === 0) return [under, over];
  const kept = entriesOf(under).filter(([key]) => !cleared.has(key));
  // Every style property is optional, so a subset is still a style.
  return [Object.fromEntries(kept) as Style, over];
};
