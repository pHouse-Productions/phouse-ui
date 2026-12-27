import { type DrawerExpandProps } from "../platform/DrawerFrame.js";
import { type PanelProps } from "./BottomSheet.js";
export type DrawerProps = PanelProps & DrawerExpandProps;
/** Slides over from the right on wide screens; a bottom sheet on phones. */
export declare const Drawer: ({ expandable, expanded, defaultExpanded, onExpandedChange, onExpand, expandHref, expandLabel, collapseLabel, ...props }: DrawerProps) => import("react").JSX.Element;
