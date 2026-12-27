import type { IconComponent } from "./icon.js";
export type SideMenuItem = {
    id: string;
    label: string;
    icon?: IconComponent;
    /** A short count or status word. */
    badge?: string | number;
    disabled?: boolean;
    /**
     * Makes the item a real link on the web, so it can open in a new tab. A plain
     * click still goes through `onSelect` and `onSelectItem`.
     */
    href?: string;
    onSelect?: () => void;
};
export type SideMenuSection = {
    /** Names the section in `openSections`. Defaults to `title`. */
    id?: string;
    title?: string;
    items: readonly SideMenuItem[];
    /**
     * Makes the title a button that opens and closes the items. The icon rail has
     * no titles, so it always shows them.
     */
    collapsible?: boolean;
    /** Defaults to true. A section also opens when its item becomes the active one. */
    defaultOpen?: boolean;
};
/**
 * `responsive` shows the sidebar from `sidebarBreakpoint` (960px) and the hamburger
 * menu below it.
 * `drawer` and `sidebar` keep one layout at every width.
 */
export type AppShellMode = "responsive" | "drawer" | "sidebar";
/** What the shell shows right now. */
export type AppShellLayout = "drawer" | "sidebar";
export declare const resolveShellLayout: (mode: AppShellMode, hasRoom: boolean) => AppShellLayout;
/** The section's name in `openSections`. One without a name never closes. */
export declare const getSectionKey: ({ id, title, }: SideMenuSection) => string | undefined;
export declare const findSideMenuItem: (sections: readonly SideMenuSection[], id: string | undefined) => SideMenuItem | undefined;
/** Runs the item's own handler, then the menu's. A disabled item does nothing. */
export declare const selectSideMenuItem: (item: SideMenuItem, onSelectItem: ((item: SideMenuItem) => void) | undefined) => void;
/** What a screen reader hears, with the badge the rail cannot show in full. */
export declare const getSideMenuItemLabel: ({ label, badge }: SideMenuItem) => string;
type ClickModifiers = {
    metaKey?: boolean;
    ctrlKey?: boolean;
    shiftKey?: boolean;
};
/** A modified click asks the browser for a new tab or window. */
export declare const opensElsewhere: (event: ClickModifiers) => boolean;
export {};
