/**
 * One elevation step. `boxShadow` is the web form. The other values are the
 * native form. A step with only `boxShadow` uses it on every platform.
 */
export type ThemeShadow = Readonly<{
    boxShadow: string;
    shadowColor?: string;
    shadowOffset?: Readonly<{
        width: number;
        height: number;
    }>;
    shadowOpacity?: number;
    shadowRadius?: number;
    /** Android depth. It cannot show an offset or a color. */
    elevation?: number;
}>;
export declare const shadowTokenNames: readonly ["none", "sm", "md", "lg"];
export type ShadowToken = (typeof shadowTokenNames)[number];
export type ThemeShadows = Readonly<Record<ShadowToken, ThemeShadow>>;
export declare const noShadow: ThemeShadow;
/** Builds the web and native forms of a shadow from one set of numbers. */
export declare const createShadow: ({ color, opacity, x, y, blur, elevation, }: {
    /** #RRGGBB */
    color: string;
    opacity: number;
    x?: number;
    y: number;
    blur: number;
    elevation?: number;
}) => ThemeShadow;
