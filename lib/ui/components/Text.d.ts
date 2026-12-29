import type { Ref } from "react";
import { type TextInstance, type TextProps as NativeTextProps } from "react-native";
import type { TextVariant } from "../tokens/scales.js";
export type TextTone = "default" | "muted" | "subtle" | "accent" | "success" | "warning" | "danger" | "inverse";
export type TextProps = NativeTextProps & {
    variant?: TextVariant;
    tone?: TextTone;
    /** Fixed-width digits for amounts, dates, counts and table columns. */
    tabular?: boolean;
    align?: "left" | "center" | "right";
    ref?: Ref<TextInstance>;
};
export declare const Text: ({ variant, tone, tabular, align, style, ...props }: TextProps) => import("react").JSX.Element;
export type HeadingProps = Omit<TextProps, "variant" | "role"> & {
    /** Document outline level. It also picks the default type style. */
    level?: 1 | 2 | 3 | 4;
    variant?: "display" | "title" | "section" | "label";
};
export declare const Heading: ({ level, variant, style, ...props }: HeadingProps) => import("react").JSX.Element;
