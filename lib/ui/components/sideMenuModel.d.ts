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
    /** How many things wait in this group. It stays in view while the group is closed. */
    count?: number;
    /** A short status word instead, such as "New". It wins over `count`. */
    badge?: string | number;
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
/** What the title of a group shows at its end. */
export declare const getSectionBadge: ({ badge, count, }: Pick<SideMenuSection, "badge" | "count">) => string | undefined;
/**
 * The sections with an item that has every word of the search. A group whose title has
 * them keeps all its items.
 */
export declare const searchSections: (sections: readonly SideMenuSection[], query: string) => readonly SideMenuSection[];
type ClickModifiers = {
    metaKey?: boolean;
    ctrlKey?: boolean;
    shiftKey?: boolean;
    button?: number;
    nativeEvent?: {
        metaKey?: boolean;
        ctrlKey?: boolean;
        shiftKey?: boolean;
        button?: number;
    };
};
/** A modified or non-primary click asks the browser for a new tab, window or menu. */
export declare const opensElsewhere: (event: ClickModifiers) => boolean;
export {};
