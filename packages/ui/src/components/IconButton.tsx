import type { Ref } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  type GestureResponderEvent,
  type ViewInstance,
} from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { usePressScale } from "../platform/useMotion";
import { usePressTarget, type PressHandler } from "../platform/usePressTarget";
import { useResponsive } from "../platform/useResponsive";
import { isWeb, webProps } from "../platform/web";
import { splitIconStyle, useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getControlHeight, type ControlSize } from "../tokens/scales";
import {
  getButtonColors,
  type ButtonTone,
  type ButtonVariant,
} from "./buttonColors";
import { AnimatedPressable } from "./AnimatedPressable";
import type { IconComponent } from "./icon";
import { opensElsewhere } from "./sideMenuModel";
import { SlotIcon } from "./SlotIcon";

export type IconButtonProps = SlotProps<"IconButton"> & {
  icon: IconComponent;
  /** Required because an icon alone has no accessible name. */
  "aria-label": string;
  /** Gets the event of the press. */
  onPress?: PressHandler;
  /**
   * Keeps every press here, even while the button is disabled or loading. Set it on a
   * button inside a row or card that opens on press.
   */
  stopPropagation?: boolean;
  /** The browser's tooltip on hover. Phones have none. */
  title?: string;
  /**
   * Makes it a real link on the web. A plain click still runs `onPress` when there is
   * one. iOS and Android need `onPress`.
   */
  href?: string;
  variant?: ButtonVariant;
  /**
   * `danger` makes an `outline`, `ghost` or `secondary` button red without filling it.
   * With `primary` it looks like the `danger` variant.
   */
  tone?: ButtonTone;
  size?: ControlSize;
  loading?: boolean;
  /** For a button that stays on or off. It looks held down while on. */
  pressed?: boolean;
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
  stopPropagation = false,
  title,
  href,
  pressed: isOn,
  "aria-expanded": ariaExpanded,
  "aria-controls": ariaControls,
  "aria-haspopup": ariaHasPopup,
  variant = "ghost",
  tone = "default",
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
  const interaction = useInteraction();
  const { hovered, focusVisible, interactionProps } = interaction;
  const { targetProps, holdsTouch, handlePress } = usePressTarget({
    ref,
    title,
    stopPropagation,
    inactive: disabled || loading,
  });
  const isHeld = interaction.pressed && !holdsTouch;
  const pressed = isHeld || isOn === true;
  const focusRing = useFocusRing(focusVisible);
  const palette = getButtonColors(
    colors,
    variant,
    { hovered, pressed, disabled },
    tone,
  );
  const side = getControlHeight(size, touch, density);
  // A theme's icon color is for a plain button. It would hide that a button is off, red
  // or filled, so there only the button's own `styles` can change the color.
  const hasStateColor =
    disabled ||
    tone === "danger" ||
    variant === "primary" ||
    variant === "danger";
  const iconStyle = [
    slot("icon"),
    hasStateColor && {
      color: splitIconStyle(slotStyles?.icon, palette.content).color,
    },
  ];
  const frame = slot(
    [
      "root",
      variant,
      tone === "danger" && "dangerTone",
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
    isHeld,
    StyleSheet.flatten(frame)?.transform,
  );
  const isLink = isWeb && Boolean(href) && !disabled && !loading;
  const press = (event?: GestureResponderEvent) => {
    if (isLink && event) {
      if (!onPress || opensElsewhere(event as object)) return;
      event.preventDefault();
    }
    onPress?.(event);
  };
  return (
    <AnimatedPressable
      {...interactionProps}
      {...webProps({
        "aria-controls": ariaControls,
        "aria-haspopup": ariaHasPopup,
        "aria-pressed": isOn,
      })}
      {...targetProps}
      {...(isLink ? { href } : {})}
      role={isLink ? "link" : "button"}
      aria-label={ariaLabel}
      aria-busy={loading}
      aria-expanded={ariaExpanded}
      // Phones have no "pressed" state, so they say "selected".
      aria-selected={isWeb ? undefined : isOn}
      onPress={handlePress(press)}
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
