import { createContext, useContext } from "react";
import type { DisclosureTriggerProps } from "../hooks/useDisclosure";
import type { AppShellLayout } from "./sideMenuModel";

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

const nothing = () => undefined;
const noShell: AppShellContextValue = {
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
export const useAppShell = (): AppShellState => {
  const { triggerProps: _, ...state } = useContext(AppShellContext);
  return state;
};
