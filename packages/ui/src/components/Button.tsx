import { createContext, useContext, type Ref } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  View,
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
import { getDensityScale } from "../tokens/density";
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
import { Text } from "./Text";

export type ButtonProps = SlotProps<"Button"> & {
  children: string;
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
  leftIcon?: IconComponent;
  rightIcon?: IconComponent;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  /** Overrides the visible label when it lacks context, such as "Edit". */
  "aria-label"?: string;
  /** The `id` of text that explains the button. Web only. */
  "aria-describedby"?: string;
  /** For a button that opens and closes something. `useDisclosure` sets these. */
  "aria-expanded"?: boolean;
  "aria-controls"?: string;
  /** What the button opens. Web only. */
  "aria-haspopup"?: "menu" | "dialog" | "listbox";
  /** For a button that stays on or off. It looks held down while on. */
  pressed?: boolean;
  /** The same for screen readers only, when you draw the state yourself. */
  "aria-pressed"?: boolean;
  testID?: string;
  ref?: Ref<ViewInstance>;
};

/** Lets stacked action rows stretch their buttons without a prop on each. */
export const FillButtonsContext = createContext(false);

export const Button = ({
  children,
  onPress,
  stopPropagation = false,
  title,
  href,
  variant = "primary",
  tone = "default",
  size = "md",
  leftIcon,
  rightIcon,
  loading = false,
  disabled = false,
  fullWidth = false,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  "aria-expanded": ariaExpanded,
  "aria-controls": ariaControls,
  "aria-haspopup": ariaHasPopup,
  pressed: isOn,
  "aria-pressed": ariaPressed = isOn,
  styles: slotStyles,
  style,
  testID,
  ref,
}: ButtonProps) => {
  const { colors, density, spacing } = useTheme();
  const styles = useStyles();
  const slot = useSlots("Button", slotStyles);
  const fill = useContext(FillButtonsContext) || fullWidth;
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
  const horizontalPadding = getDensityScale(density).space(
    { sm: spacing.md, toolbar: spacing.md, md: spacing.lg, lg: 20 }[size],
  );
  const labelStyle = slot("label", [styles.label, { color: palette.content }]);
  // Icons and the spinner follow a custom label color.
  const { color: ink } = splitIconStyle(labelStyle, palette.content);
  const iconSize = size === "sm" || size === "toolbar" ? 14 : 16;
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
        minHeight: getControlHeight(size, touch, density),
        paddingHorizontal: horizontalPadding,
        backgroundColor: palette.background,
        borderColor: palette.border,
      },
      fill && styles.fill,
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
    <View style={styles.hug}>
      <AnimatedPressable
        {...interactionProps}
        {...webProps({
          "aria-controls": ariaControls,
          "aria-describedby": ariaDescribedBy,
          "aria-haspopup": ariaHasPopup,
          "aria-pressed": ariaPressed,
        })}
        {...targetProps}
        {...(isLink ? { href } : {})}
        role={isLink ? "link" : "button"}
        aria-label={ariaLabel ?? children}
        aria-busy={loading}
        aria-expanded={ariaExpanded}
        // Phones have no "pressed" state, so they say "selected".
        aria-selected={isWeb ? undefined : ariaPressed}
        onPress={handlePress(press)}
        testID={testID}
        style={[frame, pressScale]}
      >
        <View
          style={slot("content", [styles.content, loading && styles.hidden])}
        >
          {leftIcon && (
            <SlotIcon
              icon={leftIcon}
              size={iconSize}
              color={palette.content}
              style={slot("icon", { color: ink })}
            />
          )}
          <Text
            variant={size === "lg" ? "body" : "label"}
            numberOfLines={1}
            style={labelStyle}
          >
            {children}
          </Text>
          {rightIcon && (
            <SlotIcon
              icon={rightIcon}
              size={iconSize}
              color={palette.content}
              style={slot("icon", { color: ink })}
            />
          )}
        </View>
        {loading && (
          <View style={styles.spinner}>
            <ActivityIndicator size={16} color={ink} />
          </View>
        )}
      </AnimatedPressable>
    </View>
  );
};

const useStyles = createThemedStyles(({ borders, radii, spacing }) => ({
  // Keeps content width in a column and follows alignment in a row.
  hug: { flexDirection: "row" },
  base: {
    alignItems: "center",
    borderRadius: radii.md,
    borderWidth: borders.width,
    flexShrink: 0,
    justifyContent: "center",
  },
  fill: { flexGrow: 1, flexShrink: 1 },
  content: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
  label: { fontWeight: "600" },
  hidden: { opacity: 0 },
  spinner: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
}));
