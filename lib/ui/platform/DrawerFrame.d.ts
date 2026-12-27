export type DrawerExpandProps = {
    /**
     * Adds a button that widens a side drawer to the whole window, and back. Only from
     * 768px, because a phone shows a sheet that is already as wide as the screen.
     */
    expandable?: boolean;
    /** Controls the width. Leave it out to start each opening from `defaultExpanded`. */
    expanded?: boolean;
    defaultExpanded?: boolean;
    onExpandedChange?: (expanded: boolean) => void;
    /** Runs instead of widening the drawer, such as to open a page of its own. */
    onExpand?: () => void;
    /**
     * The address of that page. Makes the button a real link on the web. A plain click
     * still runs `onExpand` when there is one. iOS and Android need `onExpand`.
     */
    expandHref?: string;
    /** Defaults to "Expand to full screen". */
    expandLabel?: string;
    /** Defaults to "Restore drawer size". */
    collapseLabel?: string;
};
export type DrawerWidth = {
    expanded: boolean;
    setExpanded: (expanded: boolean) => void;
};
type DrawerFrame = DrawerWidth & Pick<DrawerExpandProps, "onExpand" | "expandHref" | "expandLabel" | "collapseLabel"> & {
    /** The drawer's own header already has the button. */
    hasButton: boolean;
    /** Lets the content decide the width, until it passes null. */
    claim: (width: DrawerWidth | null) => void;
};
/** The side drawer around some content. Null in a page, a sheet or a dialog. */
export declare const DrawerFrameContext: import("react").Context<DrawerFrame | null>;
export {};
