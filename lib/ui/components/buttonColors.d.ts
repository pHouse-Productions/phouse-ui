import type { ThemeColors } from "../tokens/theme.js";
export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
/** `danger` turns a quiet button red, such as an outlined "Delete". */
export type ButtonTone = "default" | "danger";
type ButtonState = {
    hovered: boolean;
    pressed: boolean;
    disabled: boolean;
};
type ButtonColors = {
    background: string;
    border: string;
    content: string;
};
export declare const getButtonColors: (colors: ThemeColors, look: ButtonVariant, { hovered, pressed, disabled }: ButtonState, tone?: ButtonTone) => ButtonColors;
export {};
