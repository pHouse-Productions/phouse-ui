import type { ThemeAppearance } from "../tokens/appearance.js";
import { type SegmentedControlProps } from "./SegmentedControl.js";
export type ThemeSelectorProps = Pick<SegmentedControlProps<ThemeAppearance>, "size" | "fullWidth" | "styles" | "style"> & {
    value: ThemeAppearance;
    onValueChange: (value: ThemeAppearance) => void;
    /** Defaults to "Appearance". */
    "aria-label"?: string;
};
/** Light, dark, or whatever the device uses. */
export declare const ThemeSelector: ({ "aria-label": ariaLabel, ...props }: ThemeSelectorProps) => import("react").JSX.Element;
