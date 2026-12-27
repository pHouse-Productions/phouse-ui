"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useMemo } from "react";
import { ThemeContext, useThemeContext } from "./ThemeContext.js";
const cache = new WeakMap();
/** The theme in one region's colors. It keeps its identity, as styles need. */
const getRegionTheme = (theme, name) => {
    const region = theme.regions?.[name];
    if (!region)
        return theme;
    const known = cache.get(theme) ?? {};
    const regionTheme = known[name] ?? { ...theme, ...region };
    cache.set(theme, { ...known, [name]: regionTheme });
    return regionTheme;
};
/**
 * Draws its content in the theme's colors for the side menu or the top bar.
 * `AppShell` and `SideMenu` already use it. Wrap your own frame's bar in it.
 */
export const ThemeRegion = ({ name, children, }) => {
    const outer = useThemeContext();
    const value = useMemo(() => {
        const page = outer.page ?? outer;
        const theme = getRegionTheme(page.theme, name);
        return theme === outer.theme ? outer : { ...page, theme, page };
    }, [outer, name]);
    return (_jsx(ThemeContext.Provider, { value: value, children: children }));
};
/** Overlays float over the page, so they leave the region that opened them. */
export const PageTheme = ({ children }) => {
    const value = useThemeContext();
    return (_jsx(ThemeContext.Provider, { value: value.page ?? value, children: children }));
};
