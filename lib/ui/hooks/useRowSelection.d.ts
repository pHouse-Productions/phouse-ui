export type UseRowSelectionOptions = {
    /** The rows on screen. "Select all" covers exactly these. */
    visibleIds: readonly string[];
    /** Every row there is. Ticks on other ids no longer count. */
    knownIds?: readonly string[];
    /** Controls the selection. Leave it out to let the hook own it. */
    selectedIds?: readonly string[];
    onSelectedIdsChange?: (ids: string[]) => void;
};
/** Ticked rows, and what a "select all" box over them should show. */
export declare const useRowSelection: ({ visibleIds, knownIds, selectedIds: controlled, onSelectedIdsChange, }: UseRowSelectionOptions) => {
    selectedIds: readonly string[];
    isSelected: (id: string) => boolean;
    toggle: (id: string) => void;
    /** For the "select all" box: `mixed` when only some rows are ticked. */
    allState: boolean | "mixed";
    /** Ticks every visible row, or unticks them when all are. */
    toggleAll: () => void;
    /** Ticked rows that a search, a filter or paging hides. */
    hiddenCount: number;
    clear: () => void;
};
export type RowSelection = ReturnType<typeof useRowSelection>;
