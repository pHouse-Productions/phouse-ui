import { type ReactNode } from "react";
import { type DrawerExpandProps, type DrawerWidth } from "../platform/DrawerFrame.js";
/** Widens a drawer or opens a page, and goes back from a wide drawer. */
export declare const ExpandButton: ({ expanded, setExpanded, onExpand, expandHref, expandLabel, collapseLabel, }: DrawerWidth & Pick<DrawerExpandProps, "onExpand" | "expandHref" | "expandLabel" | "collapseLabel">) => import("react").JSX.Element;
/**
 * The button for content that draws its own header inside a drawer. Its own props win
 * over the drawer's. Outside a drawer there is only a button for a page to open.
 */
export declare const useContentExpand: ({ expandable, expanded, defaultExpanded, onExpandedChange, ...own }: DrawerExpandProps) => ReactNode;
