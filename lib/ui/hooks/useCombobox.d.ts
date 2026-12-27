import type { GestureResponderEvent } from "react-native";
import { type SelectOption } from "../components/selectOptions.js";
import { type UseDisclosureOptions } from "./useDisclosure.js";
import { type SearchFn } from "./useLatestSearch.js";
export type ComboboxOption = SelectOption;
/** One value, or a list of them with `multiple`. */
export type ComboboxSelection = {
    multiple?: false;
    value: string | null;
    onValueChange: (value: string | null) => void;
} | {
    multiple: true;
    value: readonly string[];
    onValueChange: (value: string[]) => void;
};
export type ComboboxBehavior<Option extends ComboboxOption = ComboboxOption> = Pick<UseDisclosureOptions, "isOpen" | "defaultOpen" | "onOpenChange"> & {
    /** The choices to show now. With `searchFn` they come from the search. */
    options?: readonly Option[];
    /**
     * Details of picked values that `options` may not have, such as the names
     * saved with a record. Anything picked here is remembered by itself.
     */
    selectedOptions?: readonly Option[];
    /**
     * Your own search: fetch, then pass new `options`. The field keeps its own
     * text, so a slow answer never changes what someone types. Without this or
     * `searchFn`, the hook filters `options` itself.
     */
    onSearchChange?: (query: string) => void;
    /** Lets the hook search. It cancels old requests and drops late answers. */
    searchFn?: SearchFn<Option>;
    /** Wait after the last key. Defaults to 250 with `searchFn`, else to 0. */
    searchDebounceMs?: number;
    loading?: boolean;
    error?: string | null;
    onRetry?: () => void;
    /** Adds a "Create" row for text that matches nothing. */
    onCreate?: (query: string) => void | Promise<void>;
    /**
     * Every value that still fits, such as the sites of the chosen client. The
     * hook drops other picks and reports them to `onPruneInvalid`.
     */
    validValues?: readonly string[];
    onPruneInvalid?: (removed: string[]) => void;
};
export type UseComboboxOptions<Option extends ComboboxOption = ComboboxOption> = ComboboxSelection & ComboboxBehavior<Option> & {
    /**
     * Lists the picks first, also those a search does not find, so they can be
     * unpicked. They move there when the list opens or the search changes, and
     * never under someone's finger. The first `pinnedCount` options are pinned.
     */
    pinSelected?: boolean;
};
type KeyPress = {
    key: string;
    repeat?: boolean;
};
/** Splits picks into those that still fit and those that do not. */
export declare const pruneValues: (values: readonly string[], validValues: readonly string[]) => {
    kept: string[];
    removed: string[];
};
/**
 * Search, selection and keyboard behavior for picking one or more records from a
 * list too long to load. Picks keep their labels after the search moves on.
 */
export declare const useCombobox: <Option extends ComboboxOption = ComboboxOption>(props: UseComboboxOptions<Option>) => {
    multiple: boolean;
    values: readonly string[];
    /** The picks with their labels, in the order they were made. */
    selectedOptions: (ComboboxOption | Option)[];
    options: Option[];
    /** How many of `options` are picks that `pinSelected` put first. */
    pinnedCount: number;
    query: string;
    setQuery: (text: string) => void;
    isSearching: boolean;
    error: string | null;
    retry: () => void;
    isOpen: boolean;
    open: () => void;
    close: () => void;
    toggle: () => void;
    toggleOption: (value: string) => void;
    removeValue: (value: string) => void;
    clear: () => void;
    canCreate: boolean;
    create: () => Promise<boolean>;
    isCreating: boolean;
    createError: string | null;
    highlightedIndex: number;
    /** True once an arrow key has moved the highlight. */
    isNavigating: boolean;
    handleKey: ({ key, repeat }: KeyPress) => boolean;
    /** Id of the highlighted option while the list is open. */
    activeId: string | undefined;
    /** Spread on the `Pressable` that opens the list. */
    getTriggerProps: () => {
        role: "combobox";
        "aria-expanded": boolean;
        onPress: (event?: GestureResponderEvent) => void;
    };
    /** Spread on the `TextInput` that searches. */
    getSearchProps: () => {
        role: "combobox";
        value: string;
        onChangeText: (text: string) => void;
        onKeyPress: (event: {
            nativeEvent: KeyPress;
            preventDefault: () => void;
        }) => void;
        autoCorrect: boolean;
    };
    /** Spread on the `View` around the options. */
    getListProps: () => {
        role: "list";
    };
    /** Spread on each option's `Pressable`. The index is into `options`. */
    getOptionProps: (index: number) => {
        id: string;
        role: "option";
        "aria-label": string | undefined;
        "aria-selected": boolean;
        disabled: boolean | undefined;
        tabIndex: -1;
        onPress: () => void;
        onHoverIn: () => void;
    };
    /** Spread on the "Create" row. Show it while `canCreate` is true. */
    getCreateProps: () => {
        id: string;
        role: "option";
        "aria-selected": boolean;
        "aria-busy": boolean;
        disabled: boolean;
        tabIndex: -1;
        onPress: () => undefined;
        onHoverIn: () => void;
    };
};
export type ComboboxState = ReturnType<typeof useCombobox>;
export {};
