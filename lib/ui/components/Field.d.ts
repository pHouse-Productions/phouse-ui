import type { ReactNode } from "react";
import { type StyleProp, type TextStyle, type ViewStyle } from "react-native";
export type FieldProps = {
    label?: string;
    helperText?: string;
    /** Replaces the helper text and is announced when it appears. */
    error?: string;
    required?: boolean;
};
/** Label above, message below. Shared by every labelled control. */
export declare const Field: ({ label, helperText, error, required, messageId, onLabelPress, slots, children, }: FieldProps & {
    messageId?: string;
    onLabelPress?: () => void;
    /** Slot overrides from the control that owns this field. */
    slots: {
        root: StyleProp<ViewStyle>;
        label: StyleProp<TextStyle>;
        message: StyleProp<TextStyle>;
    };
    children: ReactNode;
}) => import("react").JSX.Element;
