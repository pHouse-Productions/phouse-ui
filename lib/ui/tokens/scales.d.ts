import { type Density } from "./density.js";
/**
 * Default scales. A custom theme can replace any step, so read the active values
 * from `createThemedStyles` or `useTheme` and never from here in a component.
 */
export declare const spacing: {
    readonly xxs: 2;
    readonly xs: 4;
    readonly sm: 8;
    readonly md: 12;
    readonly lg: 16;
    readonly xl: 24;
    readonly xxl: 32;
    readonly xxxl: 48;
};
export type SpacingToken = keyof typeof spacing;
export type ThemeSpacing = Readonly<Record<SpacingToken, number>>;
export declare const radii: {
    readonly sm: 4;
    readonly md: 6;
    readonly lg: 10;
    readonly xl: 16;
    readonly full: 999;
};
export type RadiusToken = keyof typeof radii;
export type ThemeRadii = Readonly<Record<RadiusToken, number>>;
/**
 * Overlays and tables adapt at `wide`, app navigation at `desktop`, and roomy
 * page layouts at `large`.
 */
export declare const breakpoints: {
    readonly wide: 768;
    readonly desktop: 960;
    readonly large: 1200;
};
export type Breakpoint = "sm" | "md" | "lg" | "xl";
/** `md` starts at 768, `lg` at 960 and `xl` at 1200. */
export declare const resolveBreakpoint: (width: number) => Breakpoint;
export declare const typeScale: {
    readonly display: {
        readonly fontSize: 30;
        readonly lineHeight: 36;
        readonly fontWeight: "600";
        readonly letterSpacing: -0.6;
    };
    readonly title: {
        readonly fontSize: 20;
        readonly lineHeight: 28;
        readonly fontWeight: "600";
        readonly letterSpacing: -0.3;
    };
    readonly section: {
        readonly fontSize: 16;
        readonly lineHeight: 24;
        readonly fontWeight: "600";
        readonly letterSpacing: -0.1;
    };
    readonly body: {
        readonly fontSize: 15;
        readonly lineHeight: 22;
        readonly fontWeight: "400";
        readonly letterSpacing: 0;
    };
    readonly control: {
        readonly fontSize: 14;
        readonly lineHeight: 20;
        readonly fontWeight: "400";
        readonly letterSpacing: 0;
    };
    readonly label: {
        readonly fontSize: 13;
        readonly lineHeight: 18;
        readonly fontWeight: "500";
        readonly letterSpacing: 0;
    };
    readonly caption: {
        readonly fontSize: 12;
        readonly lineHeight: 16;
        readonly fontWeight: "400";
        readonly letterSpacing: 0.1;
    };
    readonly mono: {
        readonly fontSize: 13;
        readonly lineHeight: 20;
        readonly fontWeight: "400";
        readonly letterSpacing: 0;
    };
};
export type TextVariant = keyof typeof typeScale;
export type FontWeight = "400" | "500" | "600" | "700" | "800" | "900";
/** `numeric` is for `tabular` text: amounts, dates and counts. */
export declare const fontFaceNames: readonly ["sans", "heading", "mono", "numeric"];
export type FontFace = (typeof fontFaceNames)[number];
export type TypeStyle = Readonly<{
    fontSize: number;
    lineHeight: number;
    fontWeight: FontWeight;
    letterSpacing: number;
    textTransform?: "none" | "uppercase" | "lowercase" | "capitalize";
    /** Which of the theme's faces to use, when not the variant's usual one. */
    face?: FontFace;
}>;
export type ThemeTypography = Readonly<Record<TextVariant, TypeStyle>>;
/** Only the size of a type style, for text that keeps its own weight. */
export declare const textSize: ({ fontSize, lineHeight }: TypeStyle) => {
    fontSize: number;
    lineHeight: number;
};
/** `toolbar` is the one height for a search, chips and buttons in a line. */
export type ControlSize = "sm" | "md" | "lg" | "toolbar";
/** Pointer layouts can be dense. Touch layouts keep a 44px minimum target. */
export declare const getControlHeight: (size: ControlSize, touch: boolean, density?: Density) => number;
/** How tall a chip is drawn. A finger presses a taller area around it. */
export declare const getChipHeight: (touch: boolean, density?: Density) => number;
