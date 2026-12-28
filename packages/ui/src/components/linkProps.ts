import type { GestureResponderEvent } from "react-native";
import { isWeb } from "../platform/web";
import { opensElsewhere } from "./sideMenuModel";

export type LinkTarget = {
  onPress?: () => void;
  /**
   * Makes it a real link on the web. A plain click still runs `onPress` when there is
   * one. iOS and Android need `onPress`.
   */
  href?: string;
};

/**
 * What makes a `Pressable` a link or a button, or undefined when a press has nothing
 * to do. A link leaves modified clicks to the browser, and every click when there is no
 * `onPress`.
 */
export const getLinkProps = ({ href, onPress }: LinkTarget) => {
  if (!isWeb || !href)
    return onPress && { role: "button" as const, onPress: () => onPress() };
  return {
    href,
    role: "link" as const,
    onPress: (event: GestureResponderEvent) => {
      if (!onPress || opensElsewhere(event as object)) return;
      event.preventDefault();
      onPress();
    },
  };
};
