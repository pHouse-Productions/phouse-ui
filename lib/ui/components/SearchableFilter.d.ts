import { type ComboboxBehavior } from "../hooks/useCombobox.js";
import { type SlotProps } from "../theme/slots.js";
import { type FilterListOptions, type FilterPaging } from "./FilterOptionList.js";
import type { IconComponent } from "./icon.js";
import type { SelectOption } from "./Select.js";
/** Several values, or one with `multiple={false}`. Names come along. */
export type SearchableFilterSelection = {
    multiple?: true;
    value: readonly string[];
    onValueChange: (value: string[], options: SelectOption[]) => void;
} | {
    multiple: false;
    value: string | null;
    onValueChange: (value: string | null, option: SelectOption | null) => void;
};
/** The list behind a filter, however it is shown. */
export type FilterOptionsProps = SearchableFilterSelection & FilterListOptions & Pick<ComboboxBehavior<SelectOption>, "options" | "selectedOptions" | "onSearchChange" | "searchFn" | "searchDebounceMs" | "loading" | "error" | "onRetry" | "onCreate" | "isOpen" | "defaultOpen" | "onOpenChange"> & {
    label: string;
    /** Adds "Select all", for a short list that needs no server. */
    selectAll?: boolean;
    /**
     * The choice is the filter's normal one. It shows without the look of an active
     * filter, and there is nothing to clear.
     */
    atDefault?: boolean;
};
export type SearchableFilterProps = SlotProps<"SearchableFilter"> & FilterOptionsProps & FilterPaging & {
    /** Shown before the label. */
    icon?: IconComponent;
    /** Adds an × to the chip while something is chosen. Defaults to true. */
    clearable?: boolean;
    /** Shows only the icon and how many are chosen. Needs an `icon`. */
    compact?: boolean;
    disabled?: boolean;
    testID?: string;
};
/** Runs the list and gives what `FilterOptionList` needs to draw it. */
export declare const useFilterOptions: (props: FilterOptionsProps) => {
    combobox: {
        multiple: boolean;
        values: readonly string[];
        selectedOptions: import("../index.js").ComboboxOption[];
        options: import("../index.js").ComboboxOption[];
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
        isNavigating: boolean;
        handleKey: ({ key, repeat }: {
            key: string;
            repeat?: boolean;
        }) => boolean;
        activeId: string | undefined;
        getTriggerProps: () => {
            role: "combobox";
            "aria-expanded": boolean;
            onPress: (event?: Readonly<Omit<Readonly<{
                bubbles: boolean | undefined;
                cancelable: boolean | undefined;
                currentTarget: number | import("react-native").HostInstance;
                defaultPrevented: boolean | undefined;
                dispatchConfig: Readonly<{
                    registrationName: string;
                }>;
                eventPhase: number | undefined;
                preventDefault: () => void;
                isDefaultPrevented: () => boolean;
                stopPropagation: () => void;
                isPropagationStopped: () => boolean;
                isTrusted: boolean | undefined;
                nativeEvent: Readonly<{
                    changedTouches: readonly Readonly</*elided*/ any>[];
                    force?: number | undefined;
                    identifier: number;
                    locationX: number;
                    locationY: number;
                    pageX: number;
                    pageY: number;
                    target: number | undefined;
                    timestamp: number;
                    touches: readonly Readonly</*elided*/ any>[];
                }>;
                persist: () => void;
                target: (number | undefined) | import("react-native").HostInstance;
                timeStamp: number;
                type: string | undefined;
            }>, "touchHistory"> & {
                touchHistory: Readonly<{
                    indexOfSingleActiveTouch: number;
                    mostRecentTimeStamp: number;
                    numberActiveTouches: number;
                    touchBank: ReadonlyArray<Readonly<{
                        touchActive: boolean;
                        startPageX: number;
                        startPageY: number;
                        startTimeStamp: number;
                        currentPageX: number;
                        currentPageY: number;
                        currentTimeStamp: number;
                        previousPageX: number;
                        previousPageY: number;
                        previousTimeStamp: number;
                    }>>;
                }>;
            }> | undefined) => void;
        };
        getSearchProps: () => {
            role: "combobox";
            value: string;
            onChangeText: (text: string) => void;
            onKeyPress: (event: {
                nativeEvent: {
                    key: string;
                    repeat?: boolean;
                };
                preventDefault: () => void;
            }) => void;
            autoCorrect: boolean;
        };
        getListProps: () => {
            role: "list";
        };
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
    listProps: {
        label: string;
        combobox: {
            multiple: boolean;
            values: readonly string[];
            selectedOptions: import("../index.js").ComboboxOption[];
            options: import("../index.js").ComboboxOption[];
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
            isNavigating: boolean;
            handleKey: ({ key, repeat }: {
                key: string;
                repeat?: boolean;
            }) => boolean;
            activeId: string | undefined;
            getTriggerProps: () => {
                role: "combobox";
                "aria-expanded": boolean;
                onPress: (event?: Readonly<Omit<Readonly<{
                    bubbles: boolean | undefined;
                    cancelable: boolean | undefined;
                    currentTarget: number | import("react-native").HostInstance;
                    defaultPrevented: boolean | undefined;
                    dispatchConfig: Readonly<{
                        registrationName: string;
                    }>;
                    eventPhase: number | undefined;
                    preventDefault: () => void;
                    isDefaultPrevented: () => boolean;
                    stopPropagation: () => void;
                    isPropagationStopped: () => boolean;
                    isTrusted: boolean | undefined;
                    nativeEvent: Readonly<{
                        changedTouches: readonly Readonly</*elided*/ any>[];
                        force?: number | undefined;
                        identifier: number;
                        locationX: number;
                        locationY: number;
                        pageX: number;
                        pageY: number;
                        target: number | undefined;
                        timestamp: number;
                        touches: readonly Readonly</*elided*/ any>[];
                    }>;
                    persist: () => void;
                    target: (number | undefined) | import("react-native").HostInstance;
                    timeStamp: number;
                    type: string | undefined;
                }>, "touchHistory"> & {
                    touchHistory: Readonly<{
                        indexOfSingleActiveTouch: number;
                        mostRecentTimeStamp: number;
                        numberActiveTouches: number;
                        touchBank: ReadonlyArray<Readonly<{
                            touchActive: boolean;
                            startPageX: number;
                            startPageY: number;
                            startTimeStamp: number;
                            currentPageX: number;
                            currentPageY: number;
                            currentTimeStamp: number;
                            previousPageX: number;
                            previousPageY: number;
                            previousTimeStamp: number;
                        }>>;
                    }>;
                }> | undefined) => void;
            };
            getSearchProps: () => {
                role: "combobox";
                value: string;
                onChangeText: (text: string) => void;
                onKeyPress: (event: {
                    nativeEvent: {
                        key: string;
                        repeat?: boolean;
                    };
                    preventDefault: () => void;
                }) => void;
                autoCorrect: boolean;
            };
            getListProps: () => {
                role: "list";
            };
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
        searchable: boolean;
        searchPlaceholder: string | undefined;
        emptyText: string | undefined;
        createLabel: ((query: string) => string) | undefined;
        canClear: boolean;
        onSelectAll: (() => void) | undefined;
    };
};
/**
 * A compact toolbar chip that filters by one or more values. It opens a list to
 * search and tick, in a popover on wide screens and a bottom sheet on phones.
 */
export declare const SearchableFilter: (props: SearchableFilterProps) => import("react").JSX.Element;
