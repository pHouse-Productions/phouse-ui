import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewInstance,
  type ViewStyle,
} from "react-native";
import { OverlayLayer } from "../platform/OverlayLayer";
import { Portal } from "../platform/PortalProvider";
import { usePresence } from "../platform/usePresence";
import { useResponsive } from "../platform/useResponsive";
import { noOutline } from "../platform/web";
import { getShadowStyle } from "../theme/shadowStyle";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { PageTheme } from "../theme/ThemeRegion";
import { leaving } from "./overlayParts";

type Anchor = { x: number; y: number; width: number; height: number };

const popoverSize = { minWidth: 240, maxHeight: 336 };
/** Opens upward when there is less room than this below, and more above. */
const comfortableHeight = 240;
const viewportMargin = 12;
const anchorGap = 4;

export type PopoverPanelProps = {
  visible: boolean;
  onClose: () => void;
  name: string;
  /** A ref to the control that opens it. */
  anchor: { readonly current: ViewInstance | null };
  /** Adds the owner's slot styles to the panel. */
  slot: (base: ViewStyle) => StyleProp<ViewStyle>;
  testID?: string;
  /** Room the content needs. It scrolls or shrinks when the window has less. */
  size?: { minWidth?: number; maxHeight?: number };
  /** Lines the panel up with this edge of the anchor. */
  align?: "start" | "end";
  /** Measures the anchor again when it changes, for one that can grow. */
  measureKey?: string | number;
  children: ReactNode;
};

/**
 * A panel under its anchor, or over it when there is more room above. `Popover` is the
 * public one.
 */
export const PopoverPanel = (props: PopoverPanelProps) => (
  <PageTheme>
    <Panel {...props} />
  </PageTheme>
);

const Panel = ({
  visible,
  onClose,
  name,
  anchor,
  slot,
  testID,
  size,
  align = "start",
  measureKey,
  children,
}: PopoverPanelProps) => {
  const { minWidth, maxHeight } = { ...popoverSize, ...size };
  const styles = useStyles();
  const { width, height } = useResponsive();
  const containerRef = useRef<ViewInstance>(null);
  const { mounted, progress } = usePresence(visible);
  const { motion } = useTheme();
  const [rect, setRect] = useState<Anchor | null>(null);

  useLayoutEffect(() => {
    if (!visible) return;
    anchor.current?.measureInWindow((x, y, anchorWidth, anchorHeight) =>
      setRect({ x, y, width: anchorWidth, height: anchorHeight }),
    );
  }, [visible, anchor, width, height, measureKey]);

  if (!mounted || !rect) return null;

  const below = height - (rect.y + rect.height) - anchorGap - viewportMargin;
  const above = rect.y - anchorGap - viewportMargin;
  const opensUp =
    below < Math.max(comfortableHeight, size?.maxHeight ?? 0) && above > below;
  const panelWidth = Math.min(
    Math.max(rect.width, minWidth),
    width - viewportMargin * 2,
  );
  const left = Math.min(
    Math.max(
      align === "end" ? rect.x + rect.width - panelWidth : rect.x,
      viewportMargin,
    ),
    width - panelWidth - viewportMargin,
  );
  return (
    <Portal>
      <Pressable
        aria-hidden
        tabIndex={-1}
        onPress={onClose}
        style={[styles.backdrop, !visible && leaving]}
        testID="overlay-backdrop"
      />
      <Animated.View
        style={[
          styles.popover,
          {
            left,
            width: panelWidth,
            maxHeight: Math.min(maxHeight, opensUp ? above : below),
            opacity: progress,
            // It grows out of the control that opened it.
            transformOrigin: `${align === "end" ? "right" : "left"} ${opensUp ? "bottom" : "top"}`,
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [
                    opensUp ? motion.distance.slide : -motion.distance.slide,
                    0,
                  ],
                }),
              },
              {
                scale: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [motion.scale.popover, 1],
                }),
              },
            ],
          },
          opensUp
            ? { bottom: height - rect.y + anchorGap }
            : { top: rect.y + rect.height + anchorGap },
          !visible && leaving,
        ]}
      >
        <OverlayLayer
          visible={visible}
          onDismiss={onClose}
          containerRef={containerRef}
        />
        <View
          ref={containerRef}
          role="dialog"
          aria-label={name}
          tabIndex={-1}
          testID={testID}
          style={slot(styles.content)}
        >
          {children}
        </View>
      </Animated.View>
    </Portal>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, shadows }) => ({
  backdrop: { ...StyleSheet.absoluteFill, cursor: "auto" },
  popover: { position: "absolute" },
  content: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.borderStrong,
    borderRadius: radii.lg,
    borderWidth: borders.width,
    ...getShadowStyle(shadows.lg),
    flexShrink: 1,
    ...noOutline,
    overflow: "hidden",
  },
}));
