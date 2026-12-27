import { type ReactNode } from "react";
import type { DrawerExpandProps } from "../platform/DrawerFrame.js";
import { type SlotProps } from "../theme/slots.js";
import type { StatusTone } from "../tokens/theme.js";
import { type ButtonProps } from "./Button.js";
import type { IconComponent } from "./icon.js";
import { type GridColumns } from "./ResponsiveGrid.js";
export type DetailAction = {
    label: string;
    onPress: () => void;
    icon?: IconComponent;
    variant?: ButtonProps["variant"];
    loading?: boolean;
    disabled?: boolean;
    testID?: string;
};
export type DetailMetadata = {
    label: string;
    /** Text uses fixed-width digits. Pass a node for a badge or a link. */
    value: ReactNode;
};
export type DetailTab<Value extends string = string> = {
    value: Value;
    label: string;
    count?: number;
    content: ReactNode;
};
export type RecordDetailViewProps<Tab extends string = string> = SlotProps<"RecordDetailView"> & DrawerExpandProps & {
    title: string;
    subtitle?: string;
    status?: {
        label: string;
        tone?: StatusTone;
    };
    /** The one main action. */
    primaryAction?: DetailAction;
    secondaryActions?: readonly DetailAction[];
    /** Rare or risky actions, behind a "More actions" button. */
    overflowActions?: readonly DetailAction[];
    onBack?: () => void;
    onClose?: () => void;
    metadata?: readonly DetailMetadata[];
    /** Columns by the view's own width, so a drawer gets fewer. */
    metadataColumns?: GridColumns;
    tabs?: readonly DetailTab<Tab>[];
    /** Controls the open tab. Leave it out to let the view own it. */
    tab?: Tab;
    defaultTab?: Tab;
    onTabChange?: (tab: Tab) => void;
    /** Content above the tabs, or all of it when there are none. */
    children?: ReactNode;
    /** Stays at the bottom, above the phone keyboard. */
    footer?: ReactNode;
};
/**
 * One record: what it is, its key facts and its sections. Use it as a page, or
 * in a `Drawer` with `hideHeader`, `scrollable={false}` and `size="full"`. There it
 * also has a button that widens the drawer to the whole window.
 */
export declare const RecordDetailView: <Tab extends string = string>({ title, subtitle, status, primaryAction, secondaryActions, overflowActions, onBack, onClose, metadata, metadataColumns, tabs, tab: controlledTab, defaultTab, onTabChange, children, footer, expandable, expanded, defaultExpanded, onExpandedChange, onExpand, expandHref, expandLabel, collapseLabel, styles: slotStyles, style, }: RecordDetailViewProps<Tab>) => import("react").JSX.Element;
