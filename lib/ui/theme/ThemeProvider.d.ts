import { type ReactNode } from "react";
import { type TextStyle, type ViewStyle } from "react-native";
import { type ThemeAppearance } from "../tokens/appearance.js";
import type { ResolvedTheme, Theme, ThemePresetName } from "../tokens/theme.js";
export type ThemeProviderProps = {
    children: ReactNode;
    /** Starting preset or custom theme when the provider owns the choice. */
    defaultPreset?: ThemePresetName | Theme;
    /**
     * Controls the theme from outside: a preset name, for example from saved
     * settings, or a `createTheme` result. Keep a custom theme's identity stable.
     */
    preset?: ThemePresetName | Theme;
    /** Runs when something inside calls `setPreset`. */
    onPresetChange?: (preset: ThemePresetName) => void;
    /**
     * Shows the light or the dark side of the theme, or follows the device with
     * "system". Leave it out to show the theme exactly as it is.
     */
    appearance?: ThemeAppearance;
    /** Starting choice when the provider owns it. */
    defaultAppearance?: ThemeAppearance;
    /** Runs when something inside calls `setAppearance`. */
    onAppearanceChange?: (appearance: ThemeAppearance) => void;
    /**
     * The other side of a custom theme, such as its dark version. Presets already
     * know theirs. Keep its identity stable too.
     */
    alternatePreset?: ThemePresetName | Theme;
    /**
     * Turns movement off or on, for a setting in your app or a steady test. Leave
     * it out to follow the device. A provider inside another one follows that one.
     */
    reducedMotion?: boolean;
};
export declare const ThemeProvider: ({ children, defaultPreset, preset, onPresetChange, appearance: controlledAppearance, defaultAppearance, onAppearanceChange, alternatePreset, reducedMotion: givenReducedMotion, }: ThemeProviderProps) => import("react").JSX.Element;
/** The active theme, the preset setter, and the tokens screens style with. */
export declare const useTheme: () => {
    theme: ResolvedTheme;
    presetName: "executiveLight" | "executiveDark" | "warmLight" | "warmDark" | "midnight" | null;
    setPreset: (preset: ThemePresetName) => void;
    /** Null while the app shows its theme as it is. */
    appearance: "light" | "dark" | "system" | null;
    setAppearance: (appearance: ThemeAppearance) => void;
    colors: Readonly<Record<"text" | "overlay" | "canvas" | "surface" | "surfaceRaised" | "surfaceSubtle" | "surfaceHover" | "surfacePressed" | "border" | "borderStrong" | "controlBorder" | "textMuted" | "textSubtle" | "textInverse" | "accent" | "accentHover" | "accentPressed" | "onAccent" | "accentSoft" | "accentText" | "focusRing" | "success" | "successText" | "successSoft" | "warning" | "warningText" | "warningSoft" | "danger" | "dangerHover" | "dangerPressed" | "onDanger" | "dangerText" | "dangerSoft", string>>;
    isDark: boolean;
    spacing: Readonly<Record<"sm" | "md" | "lg" | "xxs" | "xs" | "xl" | "xxl" | "xxxl", number>>;
    radii: Readonly<Record<"sm" | "md" | "lg" | "xl" | "full", number>>;
    typeScale: Readonly<Record<"display" | "mono" | "title" | "section" | "body" | "control" | "label" | "caption", Readonly<{
        fontSize: number;
        lineHeight: number;
        fontWeight: import("../index.js").FontWeight;
        letterSpacing: number;
        textTransform?: "none" | "uppercase" | "lowercase" | "capitalize";
        face?: import("./fonts.js").FontFace;
    }>>>;
    /** Font families with platform faces filled in. */
    fonts: Readonly<Record<"sans" | "heading" | "mono" | "numeric", string | undefined>>;
    density: "regular" | "dense" | "compact" | "spacious";
    borders: Readonly<{
        width: number;
        strongWidth: number;
    }>;
    shadows: Readonly<Record<"none" | "sm" | "md" | "lg", Readonly<{
        boxShadow: string;
        shadowColor?: string;
        shadowOffset?: Readonly<{
            width: number;
            height: number;
        }>;
        shadowOpacity?: number;
        shadowRadius?: number;
        elevation?: number;
    }>>>;
    motion: Readonly<{
        duration: Readonly<{
            instant: number;
            fast: number;
            normal: number;
            slow: number;
        }>;
        easing: Readonly<{
            standard: import("../index.js").MotionCurve;
            enter: import("../index.js").MotionCurve;
            exit: import("../index.js").MotionCurve;
        }>;
        spring: Readonly<{
            stiffness: number;
            damping: number;
            mass: number;
        }>;
        scale: Readonly<{
            press: number;
            popover: number;
            dialog: number;
        }>;
        distance: Readonly<{
            slide: number;
            toast: number;
        }>;
    }>;
};
/**
 * Declares a themed StyleSheet once at module level and returns the hook that
 * reads it. Each theme's sheet is created on first use and then reused.
 */
export declare const createThemedStyles: <T extends Record<string, ViewStyle | TextStyle>>(factory: (theme: ResolvedTheme) => T) => () => Readonly<T>;
