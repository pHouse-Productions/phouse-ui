import { type ReactNode, type Ref } from "react";
import { type TextInputInstance, type TextInputProps } from "react-native";
import { type SlotProps } from "../theme/slots.js";
import { type FieldProps } from "./Field.js";
import type { IconComponent } from "./icon.js";
type BaseInputProps = FieldProps & Omit<TextInputProps, "style" | "editable" | "multiline" | "onChangeText" | "value"> & {
    value: string;
    onChangeText: (value: string) => void;
    disabled?: boolean;
    ref?: Ref<TextInputInstance>;
};
export type InputProps = BaseInputProps & SlotProps<"Input"> & {
    size?: "sm" | "md" | "toolbar";
    leftIcon?: IconComponent;
    leftSlot?: ReactNode;
    rightSlot?: ReactNode;
    clearable?: boolean;
    tabular?: boolean;
};
export type TextAreaProps = BaseInputProps & SlotProps<"TextArea"> & {
    /** The lines it has room for. With `autoGrow`, when it is empty. Defaults to 4. */
    rows?: number;
    /** Gets taller with its text instead of scrolling. */
    autoGrow?: boolean;
    /** From this height in pixels it scrolls after all. */
    maxAutoGrowHeight?: number;
};
export declare const Input: (props: InputProps) => import("react").JSX.Element;
export declare const TextArea: ({ rows, ...props }: TextAreaProps) => import("react").JSX.Element;
export {};
