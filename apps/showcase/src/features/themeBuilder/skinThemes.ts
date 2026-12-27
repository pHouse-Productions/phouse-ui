import type { ResolvedTheme } from "@phouse/ui/tokens/theme";
import { createTheme } from "@phouse/ui/tokens/createTheme";
import { skinNames, skins } from "./skins";

/** Every skin as a finished theme, for previews. */
export const skinThemes = skinNames.map(
  (name): { name: typeof name; theme: ResolvedTheme } => {
    const { base, label, description, look } = skins[name];
    return { name, theme: createTheme(base, { label, description, ...look }) };
  },
);
