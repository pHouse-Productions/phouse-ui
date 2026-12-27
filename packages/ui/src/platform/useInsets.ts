import { useContext } from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

export type Insets = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

const noInsets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

export const useInsets = () => useContext(SafeAreaInsetsContext) ?? noInsets;

/**
 * Adds safe areas to whatever padding a style ends up with, so a custom style
 * never puts controls under a notch. Name only the edges the box touches.
 */
export const padForInsets = (
  style: StyleProp<ViewStyle>,
  insets: Partial<Insets>,
): ViewStyle => {
  const flat = StyleSheet.flatten(style) ?? {};
  const {
    padding,
    paddingHorizontal = padding,
    paddingVertical = padding,
  } = flat;
  const add = (own: ViewStyle["padding"], inset = 0) =>
    typeof own === "number" || own === undefined ? (own ?? 0) + inset : own;
  return {
    ...flat,
    paddingTop: add(flat.paddingTop ?? paddingVertical, insets.top),
    paddingRight: add(flat.paddingRight ?? paddingHorizontal, insets.right),
    paddingBottom: add(flat.paddingBottom ?? paddingVertical, insets.bottom),
    paddingLeft: add(flat.paddingLeft ?? paddingHorizontal, insets.left),
  };
};
