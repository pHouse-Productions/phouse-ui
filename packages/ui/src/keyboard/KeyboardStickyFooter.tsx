import { useContext, useLayoutEffect, useRef, type ReactNode } from "react";
import { View, type ViewInstance } from "react-native";
import { padForInsets, useInsets } from "../platform/useInsets";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { useKeyboardLift } from "./keyboard";
import { KeyboardFrameContext } from "./KeyboardFrame";

export type KeyboardStickyFooterProps = SlotProps<"KeyboardStickyFooter"> & {
  children: ReactNode;
  /** Set false when something below already covers the Home Indicator. */
  safeArea?: boolean;
};

/**
 * A chat composer or Save bar at the bottom of a screen. Its surface reaches
 * under the Home Indicator, then sits right on the keyboard when that opens.
 * Place it last in a column that fills the screen, or in a `KeyboardSafeView`.
 */
export const KeyboardStickyFooter = ({
  children,
  safeArea = true,
  styles: slotStyles,
  style,
}: KeyboardStickyFooterProps) => {
  const styles = useStyles();
  const slot = useSlots("KeyboardStickyFooter", slotStyles);
  const insets = useInsets();
  const ref = useRef<ViewInstance>(null);
  const { isVisible, lift } = useKeyboardLift(ref);
  const frame = useContext(KeyboardFrameContext);
  const addFooter = frame?.addFooter;
  useLayoutEffect(
    () => (safeArea ? addFooter?.() : undefined),
    [addFooter, safeArea],
  );

  const movesItself = !frame;
  const ownsInset = safeArea && (movesItself || addFooter !== undefined);
  const bottom = isVisible
    ? movesItself
      ? lift
      : 0
    : ownsInset
      ? insets.bottom
      : 0;
  return (
    <View
      ref={ref}
      style={padForInsets(slot("root", styles.footer, style), { bottom })}
    >
      {children}
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, spacing }) => ({
    footer: {
      backgroundColor: colors.surface,
      borderTopColor: colors.border,
      borderTopWidth: borders.width,
      flexShrink: 0,
      paddingHorizontal: getDensityScale(density).space(spacing.lg),
      paddingVertical: getDensityScale(density).space(spacing.md),
    },
  }),
);
