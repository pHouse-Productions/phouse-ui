import type { StyleProp, TextStyle, ViewStyle } from "react-native";
/** A chosen value that goes away when pressed. */
export declare const RemovableChip: ({ label, actionLabel, chipStyle, labelStyle, compact, disabled, onRemove, }: {
    label: string;
    /** Says what a press removes. */
    actionLabel: string;
    /** Adds the owner's slot styles to the chip and to its words. */
    chipStyle: (base: StyleProp<ViewStyle>) => StyleProp<ViewStyle>;
    labelStyle: (base: StyleProp<TextStyle>) => StyleProp<TextStyle>;
    /** Fits inside a field with a mouse. Touch sizes stay the same. */
    compact?: boolean;
    disabled?: boolean;
    onRemove: () => void;
}) => import("react").JSX.Element;
