import { Platform, type ViewStyle } from "react-native";
import type { ThemeShadow } from "../tokens/shadows";

/** A shadow token as a style for this platform. */
export const getShadowStyle = (shadow: ThemeShadow): ViewStyle => {
  const { boxShadow, ...native } = shadow;
  if (Platform.OS === "web") return { boxShadow };
  if (Platform.OS === "android") {
    // Depth cannot draw an offset or a hard edge, and must not add to one.
    if (boxShadow === "none") return { boxShadow: [], elevation: 0 };
    if (shadow.shadowRadius === 0) return { boxShadow, elevation: 0 };
  }
  if (Object.keys(native).length > 0) return native;
  return boxShadow === "none" ? {} : { boxShadow };
};
