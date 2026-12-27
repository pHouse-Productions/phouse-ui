import type { ComponentProps } from "react";
import { SlotIcon } from "./SlotIcon.js";
/** An arrow that turns when what it belongs to opens. */
export declare const Chevron: ({ open, turn, icon, ...props }: Omit<ComponentProps<typeof SlotIcon>, "icon"> & {
    open: boolean;
    /** Degrees to turn. */
    turn?: number;
    icon?: ComponentProps<typeof SlotIcon>["icon"];
}) => import("react").JSX.Element;
