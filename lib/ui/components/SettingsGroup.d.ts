import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
/** Side padding of the rows. Null outside a group. */
export declare const SettingsInsetContext: import("react").Context<number | null>;
export type SettingsGroupProps = SlotProps<"SettingsGroup"> & {
    /** `SettingsRow`s, or anything else, with a line between each. */
    children: ReactNode;
    title?: string;
    description?: string;
    /** A note below the group, such as what a setting affects. */
    footer?: string;
};
/** Related settings in one frame, which looks like the theme's cards. */
export declare const SettingsGroup: ({ children, title, description, footer, styles: slotStyles, style, }: SettingsGroupProps) => import("react").JSX.Element;
