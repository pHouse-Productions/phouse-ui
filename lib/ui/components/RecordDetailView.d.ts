import { type ReactNode, type Ref } from "react";
import { type ScrollViewInstance } from "react-native";
import type { DrawerExpandProps } from "../platform/DrawerFrame.js";
import { type SlotProps } from "../theme/slots.js";
import type { StatusTone } from "../tokens/theme.js";
import { type BadgeProps } from "./Badge.js";
import { type Breadcrumb } from "./Breadcrumbs.js";
import { type ButtonProps } from "./Button.js";
import { type AiHeaderAction } from "./headerParts.js";
import type { IconComponent } from "./icon.js";
import { type GridColumns } from "./ResponsiveGrid.js";
export type DetailBadge = {
    label: string;
    tone?: StatusTone;
    dot?: boolean;
    variant?: BadgeProps["variant"];
    icon?: IconComponent;
};
export type DetailAction = {
    label: string;
    /** Overrides the label for screen readers when it lacks context. */
    "aria-label"?: string;
    /** One line under the label while the action is in "More". */
    description?: string;
    onPress?: () => void;
    href?: string;
    icon?: IconComponent;
    variant?: ButtonProps["variant"];
    /** Higher comes first when narrow headers pick one inline action. Defaults to 0. */
    priority?: number;
    /** Deletes or cannot be undone. Goes last in "More", in the danger color. */
    destructive?: boolean;
    loading?: boolean;
    disabled?: boolean;
    testID?: string;
};
export type DetailMetadata = {
    label: string;
    value: ReactNode;
    /** Spans all columns. On by default for Markdown. */
    fullWidth?: boolean;
    /**
     * The field in `schema`. Text shows as Markdown when that field has
     * `.meta({ markdown: true })`.
     */
    name?: string;
    /** Shows text as Markdown without a `schema`. */
    format?: "markdown";
};
export type DetailTab<Value extends string = string> = {
    value: Value;
    label: string;
    count?: number;
    /** A number or short words beside the label, such as "2 of 5". Wins over `count`. */
    badge?: number | string;
    content: ReactNode;
};
export type RecordDetailViewProps<Tab extends string = string> = SlotProps<"RecordDetailView"> & DrawerExpandProps & {
    title?: string;
    subtitle?: string;
    /**
     * Makes the subtitle a link, such as to the record's client. A real link on the web,
     * where a plain click still runs `onSubtitlePress`. iOS and Android need
     * `onSubtitlePress`.
     */
    subtitleHref?: string;
    onSubtitlePress?: () => void;
    /** The way to this record, above the title. Leave the record itself out. */
    breadcrumbs?: readonly Breadcrumb[];
    status?: DetailBadge;
    badge?: DetailBadge;
    badges?: readonly DetailBadge[];
    /** Opens your assistant. Stays on the header row and never moves into "More". */
    aiAction?: AiHeaderAction;
    /** The one main action. */
    primaryAction?: DetailAction;
    secondaryActions?: readonly DetailAction[];
    /** Rare or risky actions, behind a "More actions" button. */
    overflowActions?: readonly DetailAction[];
    /**
     * Optional non-action custom content rendered below the top header row.
     * Do not pass action buttons here; use `aiAction`, `primaryAction`,
     * `secondaryActions`, or `overflowActions` instead.
     */
    headerExtra?: ReactNode;
    /**
     * Optional leading header control rendered before the back button and title,
     * such as an `AppShellMenuButton` on phone root detail views.
     */
    leading?: ReactNode;
    onBack?: () => void;
    onClose?: () => void;
    metadata?: readonly DetailMetadata[];
    /** The record's Zod schema. It says which `metadata` with a `name` is Markdown. */
    schema?: unknown;
    /** Columns by the view's own width, so a drawer gets fewer. */
    metadataColumns?: GridColumns;
    tabs?: readonly DetailTab<Tab>[];
    /** Controls the open tab. Leave it out to let the view own it. */
    tab?: Tab;
    defaultTab?: Tab;
    onTabChange?: (tab: Tab) => void;
    /**
     * Keeps only the open tab mounted. By default a visited tab stays, so an unsaved
     * edit survives a look elsewhere.
     */
    unmountInactiveTabs?: boolean;
    loading?: boolean;
    missing?: boolean;
    missingMessage?: string;
    error?: string;
    /** Adds a "Try again" button to the `error`. */
    onRetry?: () => void;
    scrollRef?: Ref<ScrollViewInstance>;
    scrollEnabled?: boolean;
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
export declare const RecordDetailView: <Tab extends string = string>({ title, subtitle, subtitleHref, onSubtitlePress, breadcrumbs, status, badge, badges, aiAction, primaryAction, secondaryActions, overflowActions, headerExtra, leading, onBack, onClose, metadata, schema, metadataColumns, tabs, tab: controlledTab, defaultTab, onTabChange, unmountInactiveTabs, loading, missing, missingMessage, error, onRetry, scrollRef, scrollEnabled, children, footer, expandable, expanded, defaultExpanded, onExpandedChange, onExpand, expandHref, expandLabel, collapseLabel, styles: slotStyles, style, }: RecordDetailViewProps<Tab>) => import("react").JSX.Element;
