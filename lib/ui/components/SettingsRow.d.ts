import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import type { IconComponent } from "./icon.js";
export type SettingsRowProps = SlotProps<"SettingsRow"> & {
    label: string;
    description?: string;
    icon?: IconComponent;
    /** The current choice, such as "English" or "3 devices". */
    value?: string;
    /**
     * A control at the end, such as `<Switch hideLabel label="Alerts" … />`. A row
     * with `onPress` shows a chevron without one.
     */
    accessory?: ReactNode;
    onPress?: () => void;
    destructive?: boolean;
    /** Shown right under the row, for a change that was not saved. */
    error?: string;
    disabled?: boolean;
    /** More under the row, such as a few badges. */
    children?: ReactNode;
    testID?: string;
};
/** One setting: what it is, what it is set to, and how to change it. */
export declare const SettingsRow: ({ label, description, icon, value, accessory, onPress, destructive, error, disabled, children, testID, styles: slotStyles, style, }: SettingsRowProps) => import("react").JSX.Element;
