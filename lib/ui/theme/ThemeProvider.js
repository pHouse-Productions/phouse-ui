"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useContext, useMemo, useState } from "react";
import { StyleSheet, useColorScheme, } from "react-native";
import { pickThemeForScheme, resolveAppearance, toTheme, } from "../tokens/appearance.js";
import { useDeviceReducedMotion } from "../platform/useReducedMotion.js";
import { defaultThemePreset } from "../tokens/presets.js";
import { resolveFonts } from "./fonts.js";
import { ThemeContext, useThemeContext } from "./ThemeContext.js";
export const ThemeProvider = ({ children, defaultPreset = defaultThemePreset, preset, onPresetChange, appearance: controlledAppearance, defaultAppearance, onAppearanceChange, alternatePreset, reducedMotion: givenReducedMotion, }) => {
    const outer = useContext(ThemeContext);
    const chosenMotion = givenReducedMotion ?? outer?.reducedMotion;
    const deviceMotion = useDeviceReducedMotion(chosenMotion === undefined);
    const reducedMotion = chosenMotion ?? deviceMotion;
    const systemScheme = useColorScheme();
    const [ownPreset, setOwnPreset] = useState(defaultPreset);
    const [ownAppearance, setOwnAppearance] = useState(defaultAppearance);
    const chosen = preset ?? ownPreset;
    const appearance = controlledAppearance ?? ownAppearance;
    const active = appearance === undefined
        ? chosen
        : pickThemeForScheme(chosen, alternatePreset, resolveAppearance(appearance, systemScheme));
    // Keeps its identity when only a setting changes, as styles need.
    const theme = useMemo(() => toTheme(active), [active]);
    const value = useMemo(() => ({
        theme,
        presetName: typeof active === "string" ? active : null,
        setPreset: (next) => {
            setOwnPreset(next);
            onPresetChange?.(next);
        },
        appearance: appearance ?? null,
        setAppearance: (next) => {
            setOwnAppearance(next);
            onAppearanceChange?.(next);
        },
        reducedMotion,
    }), [
        theme,
        active,
        onPresetChange,
        appearance,
        onAppearanceChange,
        reducedMotion,
    ]);
    return (_jsx(ThemeContext.Provider, { value: value, children: children }));
};
/** The active theme, the preset setter, and the tokens screens style with. */
export const useTheme = () => {
    const { theme, presetName, setPreset, appearance, setAppearance } = useThemeContext();
    return {
        theme,
        presetName,
        setPreset,
        /** Null while the app shows its theme as it is. */
        appearance,
        setAppearance,
        colors: theme.colors,
        isDark: theme.scheme === "dark",
        spacing: theme.spacing,
        radii: theme.radii,
        typeScale: theme.typography,
        /** Font families with platform faces filled in. */
        fonts: resolveFonts(theme),
        density: theme.density,
        borders: theme.borders,
        shadows: theme.shadows,
        motion: theme.motion,
    };
};
/**
 * Declares a themed StyleSheet once at module level and returns the hook that
 * reads it. Each theme's sheet is created on first use and then reused.
 */
export const createThemedStyles = (factory) => {
    const cache = new WeakMap();
    return () => {
        const { theme } = useThemeContext();
        const cached = cache.get(theme);
        if (cached)
            return cached;
        const created = StyleSheet.create(factory(theme));
        cache.set(theme, created);
        return created;
    };
};
