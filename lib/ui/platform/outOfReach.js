"use client";
import { webProps } from "./web.js";
/** Nobody can press, focus or hear content that is closed or on its way out. */
export const outOfReach = (hidden) => ({
    "aria-hidden": hidden || undefined,
    accessibilityElementsHidden: hidden,
    importantForAccessibility: hidden ? "no-hide-descendants" : "auto",
    ...webProps({ inert: hidden || undefined }),
});
