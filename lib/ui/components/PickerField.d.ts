import { type ReactNode } from "react";
import { type PressableProps } from "react-native";
import { type SlotResolver } from "../theme/slots.js";
import { type ControlSize } from "../tokens/scales.js";
import { type FieldProps } from "./Field.js";
import type { IconComponent } from "./icon.js";
/** What the date, time and range fields share with an app. */
export type PickerFieldProps = FieldProps & {
    /** Names the control when no visible label is shown. */
    "aria-label"?: string;
    placeholder?: string;
    /** Adds a button that empties the field. */
    clearable?: boolean;
    disabled?: boolean;
    /** Marks the field without a message. `error` does it too. */
    invalid?: boolean;
    size?: ControlSize;
    /** Runs when the picker closes, with or without a new value. */
    onClose?: () => void;
    testID?: string;
};
/** The slots every picker has. Any picker's own `slot` function fits here. */
export type PickerSlotResolver = SlotResolver<"DateField">;
type Step = {
    label: string;
    disabled: boolean;
    onPress: () => void;
};
/**
 * The frame of a field that opens a picker: a popover on wide screens, a bottom
 * sheet on phones. The clear button sits beside the pressable value, because a
 * button cannot hold another one.
 */
export declare const PickerField: ({ field: { label, helperText, error, required, "aria-label": ariaLabel, placeholder, disabled, invalid, size, testID, }, icon, text, spokenText, chips, isOpen, onClose, triggerProps, onClear, previous, next, slot, style, panelSize, measureKey, scrollable, footer, children, }: {
    field: PickerFieldProps;
    icon?: IconComponent;
    /** The value in words, or null when there is none. */
    text: string | null;
    /** The value for screen readers, when chips show it instead of `text`. */
    spokenText?: string;
    /** Removable values before the text. The box grows to fit them. */
    chips?: ReactNode;
    isOpen: boolean;
    onClose: () => void;
    triggerProps: PressableProps;
    /** Shows the clear button. */
    onClear?: () => void;
    previous?: Step;
    next?: Step;
    slot: PickerSlotResolver;
    style: Parameters<PickerSlotResolver>[2];
    panelSize?: {
        minWidth?: number;
        maxHeight?: number;
    };
    /** Changes when the chips do, so the panel follows a growing field. */
    measureKey?: string;
    /** Set false when the content brings its own scrolling list. */
    scrollable?: boolean;
    footer?: ReactNode;
    children: ReactNode;
}) => import("react").JSX.Element;
export {};
