import { parseHex } from "./contrast";

/**
 * One elevation step. `boxShadow` is the web form. The other values are the
 * native form. A step with only `boxShadow` uses it on every platform.
 */
export type ThemeShadow = Readonly<{
  boxShadow: string;
  shadowColor?: string;
  shadowOffset?: Readonly<{ width: number; height: number }>;
  shadowOpacity?: number;
  shadowRadius?: number;
  /** Android depth. It cannot show an offset or a color. */
  elevation?: number;
}>;

export const shadowTokenNames = ["none", "sm", "md", "lg"] as const;
export type ShadowToken = (typeof shadowTokenNames)[number];
export type ThemeShadows = Readonly<Record<ShadowToken, ThemeShadow>>;

export const noShadow: ThemeShadow = {
  boxShadow: "none",
  shadowOpacity: 0,
  elevation: 0,
};

/** Builds the web and native forms of a shadow from one set of numbers. */
export const createShadow = ({
  color,
  opacity,
  x = 0,
  y,
  blur,
  // Android depth is always blurred, so a solid shadow has none.
  elevation = blur === 0 ? 0 : Math.round(y / 2),
}: {
  /** #RRGGBB */
  color: string;
  opacity: number;
  x?: number;
  y: number;
  blur: number;
  elevation?: number;
}): ThemeShadow => {
  const channels = parseHex(color).join(", ");
  const ink = opacity === 1 ? color : `rgba(${channels}, ${opacity})`;
  return {
    boxShadow: `${x}px ${y}px ${blur}px ${ink}`,
    shadowColor: color,
    shadowOffset: { width: x, height: y },
    shadowOpacity: opacity,
    // CSS blur covers both sides of the edge. Native radius covers one.
    shadowRadius: blur / 2,
    elevation,
  };
};
