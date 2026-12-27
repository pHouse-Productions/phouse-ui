import type { ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import { type StatusTone } from "../tokens/theme.js";
import type { IconComponent } from "./icon.js";
export type FeedbackTone = "info" | "success" | "warning" | "danger";
export declare const feedbackTones: Record<FeedbackTone, {
    icon: IconComponent;
    status: StatusTone;
}>;
export type BannerProps = SlotProps<"Banner"> & {
    title: string;
    children?: string;
    tone?: FeedbackTone;
    action?: ReactNode;
    onDismiss?: () => void;
};
/** Inline callout that stays next to the content it explains. */
export declare const Banner: ({ title, children, tone, action, onDismiss, styles: slotStyles, style, }: BannerProps) => import("react").JSX.Element;
