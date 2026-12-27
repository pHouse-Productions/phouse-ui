import { type ReactNode } from "react";
import { type StyleProp, type ViewStyle } from "react-native";
import { type SlotProps } from "../theme/slots.js";
export type CardPadding = "none" | "sm" | "md" | "lg";
export type CardProps = SlotProps<"Card"> & {
    children: ReactNode;
    /** `flat` drops the surface and border, for grouping on an open page. */
    variant?: "default" | "subtle" | "flat";
    padding?: CardPadding;
};
export declare const Card: ({ children, variant, padding, styles: slotStyles, style, }: CardProps) => import("react").JSX.Element;
export type CardHeaderProps = {
    title: string;
    subtitle?: string;
    /** Right-aligned slot for one or two compact actions. */
    action?: ReactNode;
    style?: StyleProp<ViewStyle>;
};
export declare const CardHeader: ({ title, subtitle, action, style, }: CardHeaderProps) => import("react").JSX.Element;
type CardSectionProps = {
    children: ReactNode;
    style?: StyleProp<ViewStyle>;
};
export declare const CardContent: ({ children, style }: CardSectionProps) => import("react").JSX.Element;
export declare const CardFooter: ({ children, style }: CardSectionProps) => import("react").JSX.Element;
export {};
