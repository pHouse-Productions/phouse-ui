import { type DrawerExpandProps } from "../platform/DrawerFrame.js";
import { type PanelProps } from "./BottomSheet.js";
export type DrawerProps = PanelProps & DrawerExpandProps & {
    width?: number;
    docked?: boolean;
};
/** Slides over from the right on wide screens; a bottom sheet on phones. */
export declare const Drawer: ({ width, docked, expandable, expanded, defaultExpanded, onExpandedChange, onExpand, expandHref, expandLabel, collapseLabel, ...props }: DrawerProps) => import("react").JSX.Element;
