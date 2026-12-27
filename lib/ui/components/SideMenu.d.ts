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
    /**
     * Between the brand and the items, such as a search field. It does not scroll. The
     * icon rail hides it, and what someone typed stays.
     */
    topSlot?: ReactNode;
    /**
     * Adds a search that narrows the items, under `topSlot`. Closed groups show what it
     * finds. The icon rail hides it and shows every item.
     */
    searchable?: boolean;
    searchPlaceholder?: string;
    /** Controls the search text. Leave it out to let the menu own it. */
    searchValue?: string;
    onSearchChange?: (search: string) => void;
    /**
     * Controls which `collapsible` sections are open, by section `id` or else `title`. A
     * section you leave out follows its `defaultOpen`.
     */
    openSections?: Readonly<Record<string, boolean>>;
    /**
     * Gets every collapsible section when a person opens or closes one, and when the
     * active item moves into a closed one.
     */
    onOpenSectionsChange?: (next: Record<string, boolean>) => void;
    /**
     * Items that stay at the bottom, such as Settings and Help. They look and work like
     * the others, but the search leaves them alone.
     */
    footerItems?: readonly SideMenuItem[];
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
