import type { DisclosureTriggerProps } from "../hooks/useDisclosure.js";
import type { AppShellLayout } from "./sideMenuModel.js";
export type AppShellState = {
    /** `drawer` has a hamburger menu, and `sidebar` a sidebar or its icon rail. */
    mode: AppShellLayout;
    /** True while the sidebar is an icon rail. */
    collapsed: boolean;
    drawerOpen: boolean;
    /** Does nothing beside a sidebar, which has no drawer. */
    openDrawer: () => void;
    closeDrawer: () => void;
    toggleDrawer: () => void;
    /** Does nothing without a sidebar, or when the shell is not `collapsible`. */
    toggleCollapsed: () => void;
};
type AppShellContextValue = AppShellState & {
    triggerProps: DisclosureTriggerProps;
};
export declare const AppShellContext: import("react").Context<AppShellContextValue>;
/**
 * What the `AppShell` around this shows, and a way to change it. Outside a shell it
 * reports a sidebar and its functions do nothing, so a screen also works alone.
 */
export declare const useAppShell: () => AppShellState;
export {};
