import { type SlotProps } from "../theme/slots.js";
export type SwitchProps = SlotProps<"Switch"> & {
    label: string;
    /** Leaves the words to the row around it, such as a `SettingsRow`. */
    hideLabel?: boolean;
    description?: string;
    value: boolean;
    onValueChange: (value: boolean) => void;
    disabled?: boolean;
    testID?: string;
};
export declare const Switch: ({ label, hideLabel, description, value, onValueChange, disabled, testID, styles: slotStyles, style, }: SwitchProps) => import("react").JSX.Element;
