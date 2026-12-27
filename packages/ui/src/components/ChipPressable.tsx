import type { ReactNode, Ref } from "react";
import {
  Pressable,
  View,
  type PressableProps,
  type StyleProp,
  type ViewInstance,
  type ViewStyle,
} from "react-native";
import { useResponsive } from "../platform/useResponsive";
import { noOutline } from "../platform/web";
import { useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { getChipHeight } from "../tokens/scales";

/**
 * A small shape with a full-size press area. A finger gets 44px, while the shape
 * inside stays a slim chip.
 */
export const ChipPressable = ({
  children,
  style,
  pressStyle,
  ref,
  ...props
}: Omit<PressableProps, "children" | "style"> & {
  children: ReactNode;
  /** Draws the chip. */
  style: StyleProp<ViewStyle>;
  /** Places the press area. */
  pressStyle?: StyleProp<ViewStyle>;
  ref?: Ref<ViewInstance>;
}) => {
  const { density } = useTheme();
  const { touch } = useResponsive();
  return (
    <Pressable
      {...props}
      ref={ref}
      style={[
        noOutline,
        centered,
        touch && { minHeight: getDensityScale(density).row.touch },
        pressStyle,
      ]}
    >
      <View style={style}>{children}</View>
    </Pressable>
  );
};

/** Takes back the room that press areas add above and below a line of chips. */
export const useChipRowInset = (): ViewStyle => {
  const { density } = useTheme();
  const { touch } = useResponsive();
  if (!touch) return {};
  const extra =
    getDensityScale(density).row.touch - getChipHeight(touch, density);
  return { marginVertical: -extra / 2 };
};

const centered = { justifyContent: "center" } as const;
