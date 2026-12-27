import type { ThemeOverrides } from "@phouse/ui/tokens/createTheme";
import type { Density } from "@phouse/ui/tokens/density";
import type { ThemePresetName } from "@phouse/ui/tokens/theme";

export const radiusFeels = {
  sharp: { sm: 0, md: 0, lg: 0, xl: 0 },
  standard: { sm: 4, md: 6, lg: 10, xl: 16 },
  soft: { sm: 8, md: 12, lg: 18, xl: 28 },
} as const satisfies Record<string, ThemeOverrides["radii"]>;
export type RadiusFeel = keyof typeof radiusFeels;

export const borderWeights = {
  hairline: { width: 1, strongWidth: 2 },
  medium: { width: 1.5, strongWidth: 2.5 },
  bold: { width: 2, strongWidth: 3 },
} as const satisfies Record<string, ThemeOverrides["borders"]>;
export type BorderWeight = keyof typeof borderWeights;

/** The settings a person can keep adjusting after picking a skin. */
export type Feel = {
  radius: RadiusFeel;
  density: Density;
  borderWeight: BorderWeight;
};

export type Skin = {
  label: string;
  description: string;
  base: ThemePresetName;
  /** The builder settings nearest to `look`. A changed setting replaces it. */
  feel: Feel;
  look: ThemeOverrides;
};
