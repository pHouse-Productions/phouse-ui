import type { ThemeColors } from "../tokens/theme.js";
export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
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
export declare const getButtonColors: (colors: ThemeColors, variant: ButtonVariant, { hovered, pressed, disabled }: ButtonState) => ButtonColors;
export {};
