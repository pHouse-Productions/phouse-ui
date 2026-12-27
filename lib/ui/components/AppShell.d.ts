import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import { type SideMenuProps } from "./SideMenu.js";
import { type AppShellMode } from "./sideMenuModel.js";
export type AppShellProps = Omit<SideMenuProps, "collapsed" | "headerAction" | "roomy" | "styles" | "style"> & SlotProps<"AppShell"> & {
    /** Slot styles for the menu inside the shell. */
    menuStyles?: SideMenuProps["styles"];
    children: ReactNode;
    mode?: AppShellMode;
    /** Window width from which `responsive` shows the sidebar. Defaults to 960. */
    sidebarBreakpoint?: number;
    /**
     * Leaves the top bar out at every width, with its `title` and `actions`. Put an
     * `AppShellMenuButton` in each screen's own header instead.
     */
    hideTopBar?: boolean;
    /**
     * Marks the sidebar, the drawer and the top bar with `data-*` attributes on the
     * web, for print styles. `{ print: "hide" }` becomes `data-print="hide"`.
     */
    chromeDataSet?: Readonly<Record<string, string>>;
    /** Top bar text. The sidebar layout has a top bar only with this or `actions`. */
    title?: string;
    /** Right side of the top bar. */
    actions?: ReactNode;
    /** Controls the drawer. Leave it out to let the shell own it. */
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** Closes the drawer after an item is chosen. */
    closeOnSelect?: boolean;
    /** Closes the phone keyboard when the drawer opens. Defaults to true. */
    dismissKeyboardOnOpen?: boolean;
    /** Adds a button that shrinks the sidebar to an icon rail. */
    collapsible?: boolean;
    collapsed?: boolean;
    defaultCollapsed?: boolean;
    onCollapsedChange?: (collapsed: boolean) => void;
};
/** App frame with a sidebar on wide screens and a hamburger menu on narrow ones. */
export declare const AppShell: ({ children, mode, sidebarBreakpoint, hideTopBar, chromeDataSet, title, actions, open, defaultOpen, onOpenChange, closeOnSelect, dismissKeyboardOnOpen, collapsible, collapsed, defaultCollapsed, onCollapsedChange, onSelectItem, styles: slotStyles, style, menuStyles, ...menuProps }: AppShellProps) => import("react").JSX.Element;
