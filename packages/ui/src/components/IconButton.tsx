import type { Ref } from "react";
import { ActivityIndicator, StyleSheet, type ViewInstance } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { usePressScale } from "../platform/useMotion";
import { useResponsive } from "../platform/useResponsive";
import { webProps } from "../platform/web";
import { splitIconStyle, useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getControlHeight, type ControlSize } from "../tokens/scales";
import { getButtonColors, type ButtonVariant } from "./buttonColors";
import { AnimatedPressable } from "./AnimatedPressable";
import type { IconComponent } from "./icon";
import { SlotIcon } from "./SlotIcon";

export type IconButtonProps = SlotProps<"IconButton"> & {
  icon: IconComponent;
  /** Required because an icon alone has no accessible name. */
  "aria-label": string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ControlSize;
  loading?: boolean;
  /** For a button that opens and closes something, such as a menu. */
  "aria-expanded"?: boolean;
  "aria-controls"?: string;
  /** What the button opens. Web only. */
  "aria-haspopup"?: "menu" | "dialog" | "listbox";
  disabled?: boolean;
  testID?: string;
  ref?: Ref<ViewInstance>;
};

export const IconButton = ({
  icon,
  "aria-label": ariaLabel,
  onPress,
  "aria-expanded": ariaExpanded,
  "aria-controls": ariaControls,
  "aria-haspopup": ariaHasPopup,
  variant = "ghost",
  size = "md",
  loading = false,
  disabled = false,
  testID,
  styles: slotStyles,
  style,
  ref,
}: IconButtonProps) => {
  const { colors, density } = useTheme();
  const styles = useStyles();
  const slot = useSlots("IconButton", slotStyles);
  const { touch } = useResponsive();
  const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible);
  const palette = getButtonColors(colors, variant, {
    hovered,
    pressed,
    disabled,
  });
  const side = getControlHeight(size, touch, density);
  const iconStyle = slot("icon");
  const frame = slot(
    [
      "root",
      variant,
      hovered && "hovered",
      pressed && "pressed",
      disabled && "disabled",
    ],
    [
      styles.base,
      {
        width: side,
        height: side,
        backgroundColor: palette.background,
        borderColor: palette.border,
      },
      focusRing,
    ],
    style,
  );
  const pressScale = usePressScale(
    pressed,
    StyleSheet.flatten(frame)?.transform,
  );
  return (
    <AnimatedPressable
      {...interactionProps}
      {...webProps({
        "aria-controls": ariaControls,
        "aria-haspopup": ariaHasPopup,
      })}
      ref={ref}
      role="button"
      aria-label={ariaLabel}
      aria-busy={loading}
      aria-expanded={ariaExpanded}
      disabled={disabled || loading}
      onPress={onPress}
      testID={testID}
      style={[frame, pressScale]}
    >
      {loading ? (
        <ActivityIndicator
          size={16}
          color={splitIconStyle(iconStyle, palette.content).color}
        />
      ) : (
        <SlotIcon
          icon={icon}
          size={size === "lg" ? 20 : size === "md" ? 18 : 16}
          color={palette.content}
          strokeWidth={1.75}
          style={iconStyle}
        />
      )}
    </AnimatedPressable>
  );
};

const useStyles = createThemedStyles(({ borders, radii }) => ({
  base: {
    alignItems: "center",
    borderRadius: radii.md,
    borderWidth: borders.width,
    flexShrink: 0,
    justifyContent: "center",
  },
}));
