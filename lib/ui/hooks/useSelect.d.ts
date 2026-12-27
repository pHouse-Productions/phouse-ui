import type { GestureResponderEvent } from "react-native";
import { type SelectOption } from "../components/selectOptions.js";
import { type UseDisclosureOptions } from "./useDisclosure.js";
type KeyPress = {
    key: string;
    repeat?: boolean;
};
export type UseSelectOptions<Option extends SelectOption> = Omit<UseDisclosureOptions, "id"> & {
    options: readonly Option[];
    /** Controls the choice. Leave it out to let the hook own it. */
    value?: Option["value"] | null;
    defaultValue?: Option["value"] | null;
    onValueChange?: (value: Option["value"] | null) => void;
    /** Which options match the query. Defaults to label, description and meta. */
    filter?: (options: readonly Option[], query: string) => Option[];
    /** Highlights this option on open while nothing is chosen. */
    startValue?: Option["value"];
    /** Closes the list after a choice. Defaults to true. */
    closeOnSelect?: boolean;
};
/** Scrolls an option into view on the web. */
export declare const revealOption: (id: string | undefined) => void;
/**
 * State, search and keyboard behavior for choosing one of many. Focus stays on
 * the trigger or the search field, and `highlightedIndex` moves instead.
 */
export declare const useSelect: <Option extends SelectOption>({ options: allOptions, value: controlled, defaultValue, onValueChange, filter, startValue, closeOnSelect, ...disclosure }: UseSelectOptions<Option>) => {
    value: Option["value"] | null;
    selectedOption: Option | null;
    /** The options that match `query`, in order. */
    options: Option[];
    query: string;
    setQuery: (text: string) => void;
    isOpen: boolean;
    open: () => void;
    close: () => void;
    toggle: () => void;
    highlightedIndex: number;
    setHighlightedIndex: import("react").Dispatch<import("react").SetStateAction<number>>;
    selectOption: (next: Option["value"]) => void;
    clear: () => void;
    handleKey: ({ key, repeat }: KeyPress) => boolean;
    /** Id of the highlighted option while the list is open. */
    activeId: string | undefined;
    /** Spread on a `Pressable` that keeps focus while the list is open. */
    getTriggerProps: () => {
        role: "combobox";
        "aria-expanded": boolean;
        onPress: (event?: GestureResponderEvent) => void;
    };
    /** Spread on a `TextInput` that filters the list. */
    getSearchProps: () => {
        role: "searchbox";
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
};
export {};
