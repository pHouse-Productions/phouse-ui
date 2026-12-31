import { type ReactNode } from "react";
import { type StyleProp } from "react-native";
import { useSelect } from "../hooks/useSelect.js";
import { type SlotProps } from "../theme/slots.js";
import type { OptionListSlots } from "../tokens/componentSlots.js";
import { type FieldProps } from "./Field.js";
import type { SelectOption as BaseOption } from "./selectOptions.js";
export type SelectOption<Value extends string = string> = BaseOption<Value> & {
    /** Small leading visual, such as a swatch or icon. */
    leading?: ReactNode;
    /** Small visual at the end, such as a key to press. */
    trailing?: ReactNode;
};
export type SelectProps<Value extends string> = FieldProps & SlotProps<"Select"> & {
    /** Names the control when no visible label is shown. */
    "aria-label"?: string;
    options: readonly SelectOption<Value>[];
    value: Value | null;
    onValueChange: (value: Value) => void;
    /** Runs when the list closes, with or without a new choice. */
    onClose?: () => void;
    placeholder?: string;
    searchable?: boolean;
    searchPlaceholder?: string;
    disabled?: boolean;
    size?: "sm" | "md";
    testID?: string;
};
export declare const Select: <Value extends string>({ label, helperText, error, required, "aria-label": ariaLabel, options, value, onValueChange, onClose, placeholder, searchable, searchPlaceholder, disabled, size, testID, styles: slotStyles, style, }: SelectProps<Value>) => import("react").JSX.Element;
/** The slots of an option list. A time field's or combobox's `slot` fits too. */
export type ListSlotResolver = <Slot extends keyof OptionListSlots>(slot: Slot | readonly (Slot | false)[], base?: StyleProp<OptionListSlots[Slot]>, style?: StyleProp<OptionListSlots[Slot]>) => StyleProp<OptionListSlots[Slot]>;
/** The part of `useSelect` and `useCombobox` that the list draws. */
type OptionListState = Pick<ReturnType<typeof useSelect<SelectOption>>, "options" | "query" | "highlightedIndex" | "activeId" | "getListProps" | "getOptionProps"> & {
    isNavigating?: boolean;
    getSearchProps: () => Omit<ReturnType<ReturnType<typeof useSelect>["getSearchProps"]>, "role"> & {
        role: "searchbox" | "combobox";
    };
};
/** The search field and options inside a picker's popover or sheet. */
export declare const OptionList: ({ name, select, slot, searchable, autoFocusSearch, searchPlaceholder, emptyText, before, after, end, searchAccessory, pinnedCount, renderMark, }: {
    name: string;
    select: OptionListState;
    slot: ListSlotResolver;
    searchable?: boolean;
    /** Also starts in the search field in a narrow browser window. */
    autoFocusSearch?: boolean;
    searchPlaceholder?: string;
    /** Replaces the usual "No matches". Null shows nothing. */
    emptyText?: string | null;
    /** Between the search field and the options. */
    before?: ReactNode;
    /** More options, after the last one. */
    after?: ReactNode;
    /** Scrolls with the options but is not one of them, such as "Load more". */
    end?: ReactNode;
    /** At the end of the search field, such as a clear button. */
    searchAccessory?: ReactNode;
    /** How many options at the start are picks, under a "Selected" heading. */
    pinnedCount?: number;
    /** A box before each option, instead of a check after a chosen one. */
    renderMark?: (selected: boolean) => ReactNode;
}) => import("react").JSX.Element;
export {};
