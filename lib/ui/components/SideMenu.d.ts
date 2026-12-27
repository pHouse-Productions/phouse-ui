import { type ReactNode } from "react";
import { Animated } from "react-native";
import { type SlotProps } from "../theme/slots.js";
import { type SideMenuItem, type SideMenuSection } from "./sideMenuModel.js";
/** The menu's labels leave and return in step with the width of the sidebar. */
export declare const useRailTransition: (collapsed: boolean) => {
    isRail: boolean;
    labels: Animated.Value;
};
/** Lets brand and footer content switch to an icon-only form in the rail. */
export declare const useSideMenu: () => {
    collapsed: boolean;
};
export type SideMenuProps = SlotProps<"SideMenu"> & {
    sections: readonly SideMenuSection[];
    activeId?: string;
    onSelectItem?: (item: SideMenuItem) => void;
    /** Logo and app name. `SideMenuBrand` also handles the collapsed rail. */
    brand?: ReactNode;
    /** Account, workspace or theme summary, pinned to the bottom. */
    footer?: ReactNode;
    /** Shows icons only. */
    collapsed?: boolean;
    /** A compact control beside the brand, such as close or collapse. */
    headerAction?: ReactNode;
    /** Keeps 44px rows at every width. Touch layouts always have them. */
    roomy?: boolean;
    /** Names the navigation landmark. */
    "aria-label"?: string;
};
/** The menu itself, filling its parent. `AppShell` places it for you. */
export declare const SideMenu: (props: SideMenuProps) => import("react").JSX.Element;
export type SideMenuBrandProps = SlotProps<"SideMenuBrand"> & {
    /** Logo, about 24px. The rail shows only this. */
    mark: ReactNode;
    name: string;
    subtitle?: string;
};
export declare const SideMenuBrand: ({ mark, name, subtitle, styles: slotStyles, style, }: SideMenuBrandProps) => import("react").JSX.Element;
