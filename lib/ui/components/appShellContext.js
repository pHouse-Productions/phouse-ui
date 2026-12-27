"use client";
import { createContext, useContext } from "react";
const nothing = () => undefined;
const noShell = {
    mode: "sidebar",
    collapsed: false,
    drawerOpen: false,
    openDrawer: nothing,
    closeDrawer: nothing,
    toggleDrawer: nothing,
    toggleCollapsed: nothing,
    triggerProps: { onPress: nothing, "aria-expanded": false },
};
export const AppShellContext = createContext(noShell);
/**
 * What the `AppShell` around this shows, and a way to change it. Outside a shell it
 * reports a sidebar and its functions do nothing, so a screen also works alone.
 */
export const useAppShell = () => {
    const { triggerProps: _, ...state } = useContext(AppShellContext);
    return state;
};
