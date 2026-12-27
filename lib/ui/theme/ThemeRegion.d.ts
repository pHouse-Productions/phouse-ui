import { type ReactNode } from "react";
import type { ThemeRegionName } from "../tokens/theme.js";
/**
 * Draws its content in the theme's colors for the side menu or the top bar.
 * `AppShell` and `SideMenu` already use it. Wrap your own frame's bar in it.
 */
export declare const ThemeRegion: ({ name, children, }: {
    name: ThemeRegionName;
    children: ReactNode;
}) => import("react").JSX.Element;
/** Overlays float over the page, so they leave the region that opened them. */
export declare const PageTheme: ({ children }: {
    children: ReactNode;
}) => import("react").JSX.Element;
