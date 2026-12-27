import type { ComboboxBehavior, ComboboxSelection, SelectOption } from "../ui/index.js";
import { type QueryKey } from "@tanstack/react-query";
import { type AsyncOptionRequest, type OptionSearchOptions } from "./useOptionSearch.js";
export type AsyncComboboxRequest = AsyncOptionRequest;
export type UseAsyncComboboxOptions = ComboboxSelection & OptionSearchOptions & {
    /** Labels for values that were picked before, such as a saved record's. */
    selectedOptions?: readonly SelectOption[];
    /** Saves a new record. The hook picks the option you return. */
    onCreate?: (label: string) => Promise<SelectOption>;
    /** Other lists to load again after a create. `queryKey` always does. */
    invalidateKeys?: readonly QueryKey[];
    onOpenChange?: (isOpen: boolean) => void;
};
/** What `comboboxProps` sets on a `Combobox` or `useCombobox`. */
export type AsyncComboboxProps = ComboboxSelection & Pick<ComboboxBehavior, "options" | "selectedOptions" | "onSearchChange" | "searchDebounceMs" | "loading" | "error" | "onRetry" | "onCreate" | "onOpenChange">;
/**
 * Searches your server for a `Combobox`. An old answer never replaces a newer
 * one, and picks keep their labels when the search moves on.
 */
export declare const useAsyncCombobox: (props: UseAsyncComboboxOptions) => {
    /** Spread on a `Combobox`, or pass to `useCombobox` for your own look. */
    comboboxProps: AsyncComboboxProps;
    /** The TanStack query for the current search. */
    query: import("@tanstack/react-query").UseQueryResult<readonly SelectOption[], Error>;
    /** The text the server was last asked for. */
    search: string;
    /** The picks with their labels, whatever the search shows now. */
    selectedOptions: SelectOption[];
    isCreating: boolean;
};
