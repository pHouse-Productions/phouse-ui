import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import { type StatusTone } from "../tokens/theme.js";
import { type LinkTarget } from "./linkProps.js";
/** With `onPress` or `href` its words are a button or a link. */
export type ActivityItem = LinkTarget & {
    id: string;
    title: string;
    description?: string;
    /** Already formatted, such as "Mar 12, 9:40 AM". */
    time: string;
    /** Colors the dot. The title must still say what happened. */
    tone?: StatusTone;
    /** A short status beside the title. */
    badge?: string | {
        label: string;
        tone?: StatusTone;
    };
    /** More about it, behind a "Show details" button. */
    detail?: ReactNode;
    /**
     * The day it belongs to, already formatted, such as "Today" or "Mar 12". Items in a
     * row with the same day share one heading.
     */
    dateGroup?: string;
};
export type ActivityTimelineProps = SlotProps<"ActivityTimeline"> & {
    items: readonly ActivityItem[];
    "aria-label"?: string;
    /** There are older events. Shows a "Load more" button that runs `onLoadMore`. */
    hasMore?: boolean;
    onLoadMore?: () => unknown;
    loadingMore?: boolean;
    /** Why the older events did not load. The ones on screen stay. */
    loadMoreError?: Error | string | null;
    /** Every event there is, when the server says. */
    totalCount?: number;
};
/** What happened to a record, newest first. */
export declare const ActivityTimeline: ({ items, "aria-label": ariaLabel, hasMore, onLoadMore, loadingMore, loadMoreError, totalCount, styles: slotStyles, style, }: ActivityTimelineProps) => import("react").JSX.Element;
