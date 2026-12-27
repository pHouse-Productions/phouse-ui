import type { ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import type { IconComponent } from "./icon.js";
export type EmptyStateProps = SlotProps<"EmptyState"> & {
    title: string;
    description?: string;
    icon?: IconComponent;
    action?: ReactNode;
};
export declare const EmptyState: ({ title, description, icon, action, styles: slotStyles, style, }: EmptyStateProps) => import("react").JSX.Element;
