import { type SlotProps } from "../theme/slots.js";
export type LoadMoreProps = SlotProps<"LoadMore"> & {
    /** Rows on screen now. */
    loadedCount: number;
    /** Every row there is, when the server says. */
    totalCount?: number;
    hasMore: boolean;
    onLoadMore: () => unknown;
    loading?: boolean;
    /** Why the next page did not load. Keep showing the rows you have. */
    error?: Error | string | null;
    /** Defaults to `onLoadMore`. */
    onRetry?: () => unknown;
    /** Set true when trying again cannot help, such as without permission. */
    hideRetry?: boolean;
    /** Turns the button off while something else loads, such as a refresh. */
    disabled?: boolean;
};
/** The end of a list that loads page by page. Put it under your rows. */
export declare const LoadMore: ({ loadedCount, totalCount, hasMore, onLoadMore, loading, error, onRetry, hideRetry, disabled, styles: slotStyles, style, }: LoadMoreProps) => import("react").JSX.Element;
