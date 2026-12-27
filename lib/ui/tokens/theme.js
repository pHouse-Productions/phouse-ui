"use client";
import { z } from "zod";
/** Every color a component may use. Presets must define all of them. */
export const colorTokenNames = [
    "canvas",
    "surface",
    "surfaceRaised",
    "surfaceSubtle",
    "surfaceHover",
    "surfacePressed",
    "border",
    "borderStrong",
    "controlBorder",
    "text",
    "textMuted",
    "textSubtle",
    "textInverse",
    "accent",
    "accentHover",
    "accentPressed",
    "onAccent",
    "accentSoft",
    "accentText",
    "focusRing",
    "success",
    "successText",
    "successSoft",
    "warning",
    "warningText",
    "warningSoft",
    "danger",
    "dangerHover",
    "dangerPressed",
    "onDanger",
    "dangerText",
    "dangerSoft",
    "overlay",
];
export const themePresetNames = [
    "executiveLight",
    "executiveDark",
    "warmLight",
    "warmDark",
    "midnight",
];
// Zod 3 and Zod 4 name the enum type differently, but share this one.
export const ThemePresetNameSchema = z.enum(themePresetNames);
/** Parts of the app frame that can have their own colors. */
export const themeRegionNames = ["menu", "topBar"];
export const getToneColors = (colors, tone) => {
    switch (tone) {
        case "accent":
            return {
                solid: colors.accent,
                text: colors.accentText,
                soft: colors.accentSoft,
            };
        case "success":
            return {
                solid: colors.success,
                text: colors.successText,
                soft: colors.successSoft,
            };
        case "warning":
            return {
                solid: colors.warning,
                text: colors.warningText,
                soft: colors.warningSoft,
            };
        case "danger":
            return {
                solid: colors.danger,
                text: colors.dangerText,
                soft: colors.dangerSoft,
            };
        case "neutral":
            return {
                solid: colors.textSubtle,
                text: colors.textMuted,
                soft: colors.surfaceSubtle,
            };
    }
};
