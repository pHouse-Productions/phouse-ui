import { useMemo, type ReactNode } from "react";
import type { ResolvedTheme, ThemeRegionName } from "../tokens/theme";
import { ThemeContext, useThemeContext } from "./ThemeContext";

const cache = new WeakMap<
  ResolvedTheme,
  Partial<Record<ThemeRegionName, ResolvedTheme>>
>();

/** The theme in one region's colors. It keeps its identity, as styles need. */
const getRegionTheme = (
  theme: ResolvedTheme,
  name: ThemeRegionName,
): ResolvedTheme => {
  const region = theme.regions?.[name];
  if (!region) return theme;
  const known = cache.get(theme) ?? {};
  const regionTheme = known[name] ?? { ...theme, ...region };
  cache.set(theme, { ...known, [name]: regionTheme });
  return regionTheme;
};

/**
 * Draws its content in the theme's colors for the side menu or the top bar.
 * `AppShell` and `SideMenu` already use it. Wrap your own frame's bar in it.
 */
export const ThemeRegion = ({
  name,
  children,
}: {
  name: ThemeRegionName;
  children: ReactNode;
}) => {
  const outer = useThemeContext();
  const value = useMemo(() => {
    const page = outer.page ?? outer;
    const theme = getRegionTheme(page.theme, name);
    return theme === outer.theme ? outer : { ...page, theme, page };
  }, [outer, name]);
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

/** Overlays float over the page, so they leave the region that opened them. */
export const PageTheme = ({ children }: { children: ReactNode }) => {
  const value = useThemeContext();
  return (
    <ThemeContext.Provider value={value.page ?? value}>
      {children}
    </ThemeContext.Provider>
  );
};
