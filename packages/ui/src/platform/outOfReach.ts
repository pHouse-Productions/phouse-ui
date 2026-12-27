import type { ViewProps } from "react-native";
import { webProps } from "./web";

/** Nobody can press, focus or hear content that is closed or on its way out. */
export const outOfReach = (hidden: boolean): ViewProps => ({
  "aria-hidden": hidden || undefined,
  accessibilityElementsHidden: hidden,
  importantForAccessibility: hidden ? "no-hide-descendants" : "auto",
  ...webProps({ inert: hidden || undefined }),
});
