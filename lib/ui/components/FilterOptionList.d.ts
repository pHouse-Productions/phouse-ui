import type { ComboboxState } from "../hooks/useCombobox.js";
import type { SlotResolver } from "../theme/slots.js";
/** How the list looks, wherever it opens. */
export type FilterListOptions = {
    /**
     * A field to search the options. By default a list from your server has one, and
     * so does any list with more than 7 options.
     */
    searchable?: boolean;
    searchPlaceholder?: string;
    /** Shown when a search finds nothing. */
    emptyText?: string;
    /** The words on the "Create" row. Defaults to `Create "…"`. */
    createLabel?: (query: string) => string;
};
/** The search, the count and the options to tick, in a popover or a sheet. */
export declare const FilterOptionList: ({ label, combobox, slot, searchable, searchPlaceholder, emptyText, createLabel, canClear, onSelectAll, }: FilterListOptions & {
    label: string;
    combobox: ComboboxState;
    slot: SlotResolver<"SearchableFilter">;
    /** Set false when clearing would change nothing. */
    canClear?: boolean;
    /** Shows "Select all". */
    onSelectAll?: () => void;
}) => import("react").JSX.Element;
export declare const needsSearch: ({ searchable, isRemote, count, }: {
    searchable: boolean | undefined;
    isRemote: boolean;
    count: number;
}) => boolean;
