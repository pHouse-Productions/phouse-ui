import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  PanResponder,
  ScrollView,
  StyleSheet,
  View,
  type ViewInstance,
} from "react-native";
import { keyboardScrollProps, useKeyboardVisible } from "../keyboard/keyboard";
import {
  KeyboardFrameContext,
  movingKeyboardFrame,
} from "../keyboard/KeyboardFrame";
import { OverlayLayer } from "../platform/OverlayLayer";
import { Portal } from "../platform/PortalProvider";
import { padForInsets, useInsets } from "../platform/useInsets";
import { usePresence } from "../platform/usePresence";
import { useMove } from "../platform/useMotion";
import { useResponsive } from "../platform/useResponsive";
import { isWeb, webStyle, noOutline } from "../platform/web";
import { useDisclosure } from "../hooks/useDisclosure";
import { useSlots, type SlotProps } from "../theme/slots";
import { getShadowStyle } from "../theme/shadowStyle";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { PageTheme } from "../theme/ThemeRegion";
import { getDensityScale } from "../tokens/density";
import { DiscardDialog } from "./DiscardDialog";
import {
  Backdrop,
  leaving,
  OverlayDock,
  OverlayHeader,
  type PanelDockProps,
} from "./overlayParts";
import { useDiscardGuard, type DiscardGuardProps } from "./useDiscardGuard";

/** What a sheet or side panel draws, once something else decides when it closes. */
export type PlainPanelProps = SlotProps<"BottomSheet"> &
  PanelDockProps & {
    visible: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    /** Sits under the title, for a status badge or key figure. */
    headerAccessory?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    /**
     * Set false when the content brings its own scrolling list. `scrollRef` and
     * `scrollEnabled` then have nothing to act on.
     */
    scrollable?: boolean;
    /** Set true when the content draws its own title and close button. */
    hideHeader?: boolean;
    /** `full` makes a bottom sheet fill the screen. A side panel always does. */
    size?: "content" | "full";
    /** Closes the phone keyboard on open. Turn it off to keep someone typing. */
    dismissKeyboardOnOpen?: boolean;
    /** Links the panel to its trigger. Pass `useDisclosure().id`. */
    id?: string;
  };
export type PanelProps = PlainPanelProps & DiscardGuardProps;

const dismissDistance = 96;
/** Leaves a strip of the page in view, so a full sheet still reads as one. */
const fullSheetGap = 12;

export const BottomSheet = (props: PanelProps) => (
  <GuardedPanel {...props} render={(plain) => <PlainSheet {...plain} />} />
);

/** A sheet that never asks before it closes. */
export const PlainSheet = (props: PlainPanelProps) => (
  <PageTheme>
    <Sheet {...props} />
  </PageTheme>
);

/** Asks before unsaved changes go, whichever kind of panel holds them. */
export const GuardedPanel = ({
  dirty,
  dirtyMessage,
  confirmDiscard,
  onClose,
  render,
  ...props
}: PanelProps & { render: (props: PlainPanelProps) => ReactNode }) => {
  const { visible } = props;
  const guard = useDiscardGuard({ visible, onClose, dirty, confirmDiscard });
  return (
    <>
      {render({ ...props, onClose: guard.requestClose })}
      <DiscardDialog {...guard.dialogProps} description={dirtyMessage} />
    </>
  );
};

const Sheet = ({
  visible,
  onClose,
  title,
  description,
  headerAccessory,
  children,
  footer,
  noticeTray,
  footerDock,
  scrollRef,
  scrollEnabled = true,
  scrollable = true,
  hideHeader = false,
  size = "content",
  dismissKeyboardOnOpen,
  id,
  styles: slotStyles,
  style,
}: PlainPanelProps) => {
  const styles = useStyles();
  const slot = useSlots("BottomSheet", slotStyles);
  const { close, getOverlayProps } = useDisclosure({
    id,
    isOpen: visible,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
    closeOnEscape: false, // OverlayLayer does this with the focus trap.
    dismissKeyboardOnOpen,
  });
  const insets = useInsets();
  const isKeyboardVisible = useKeyboardVisible();
  const { height } = useResponsive();
  const full = size === "full";
  const containerRef = useRef<ViewInstance>(null);
  const { mounted, progress } = usePresence(visible, { spring: true });
  const [drag] = useState(() => new Animated.Value(0));
  const { motion } = useTheme();
  const move = useMove();
  const latest = useRef({ close, move });
  useEffect(() => {
    latest.current = { close, move };
  });
  useEffect(() => {
    // It opens in place, and leaves from where someone let go of it.
    if (visible) drag.setValue(0);
    else drag.stopAnimation();
  }, [visible, drag]);
  // One responder for the sheet's life, so a render mid-drag keeps the gesture.
  const [handlePan] = useState(() => {
    const settle = () =>
      latest.current.move(drag, 0, { spring: true, pixels: true }).start();
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gesture) =>
        drag.setValue(Math.max(0, gesture.dy)),
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dy > dismissDistance || gesture.vy > 0.8)
          latest.current.close();
        settle();
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderTerminate: settle,
    });
  });

  if (!mounted) return null;

  const entrance = progress.interpolate({
    inputRange: [0, 1, 1.25],
    // A bouncy spring lifts the sheet a little, whatever its height.
    outputRange: [height, 0, -motion.distance.toast],
    extrapolateRight: "clamp",
  });

  const panelStyle = slot("root", [styles.panel, full && styles.full], style);
  const { backgroundColor } = StyleSheet.flatten(panelStyle) ?? {};

  return (
    <Portal>
      <Backdrop
        progress={progress}
        visible={visible}
        onPress={close}
        style={slot("backdrop")}
      />
      <KeyboardAvoidingView
        behavior={isWeb ? undefined : "padding"}
        style={styles.frame}
      >
        <Animated.View
          style={[
            styles.motion,
            full
              ? { height: height - insets.top - fullSheetGap }
              : { maxHeight: height * 0.9 - insets.top },
            {
              transform: [{ translateY: Animated.add(entrance, drag) }],
            },
            !visible && leaving,
          ]}
        >
          <OverlayLayer
            visible={visible}
            onDismiss={close}
            containerRef={containerRef}
          />
          {/* Fills the gap under a sheet that springs up a little too far. */}
          <View style={[styles.underlay, { backgroundColor }]} />
          <View
            {...getOverlayProps({
              role: "dialog",
              modal: true,
              "aria-label": title,
            })}
            ref={containerRef}
            testID="bottom-sheet"
            style={padForInsets(panelStyle, {
              // The keyboard already covers the Home Indicator.
              bottom: isKeyboardVisible ? 0 : insets.bottom,
            })}
          >
            <View {...handlePan.panHandlers} style={styles.handleArea}>
              <View style={slot("handle", styles.handle)} />
            </View>
            {!hideHeader && (
              <View style={styles.header}>
                <OverlayHeader
                  title={title}
                  description={description}
                  accessory={headerAccessory}
                  onClose={close}
                  slot={slot}
                />
              </View>
            )}
            <KeyboardFrameContext.Provider value={movingKeyboardFrame}>
              {scrollable ? (
                <ScrollView
                  ref={scrollRef}
                  scrollEnabled={scrollEnabled}
                  style={[styles.body, full && styles.full]}
                  contentContainerStyle={slot("body", styles.bodyContent)}
                  {...keyboardScrollProps}
                >
                  {children}
                </ScrollView>
              ) : (
                <View style={slot("body", [styles.body, full && styles.full])}>
                  {children}
                </View>
              )}
            </KeyboardFrameContext.Provider>
            <OverlayDock
              footer={footer}
              noticeTray={noticeTray}
              footerDock={footerDock}
              slot={slot}
              name="drawer"
            />
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Portal>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, shadows, spacing }) => ({
    frame: {
      ...StyleSheet.absoluteFill,
      alignItems: "center",
      justifyContent: "flex-end",
      pointerEvents: "box-none",
    },
    motion: { flexShrink: 1, maxWidth: 640, width: "100%" },
    underlay: {
      height: 80,
      left: 0,
      position: "absolute",
      right: 0,
      top: "100%",
    },
    panel: {
      backgroundColor: colors.surfaceRaised,
      borderColor: colors.border,
      borderTopLeftRadius: radii.xl,
      borderTopRightRadius: radii.xl,
      borderWidth: borders.width,
      borderBottomWidth: 0,
      ...getShadowStyle(shadows.lg),
      flexShrink: 1,
      ...noOutline,
      overflow: "hidden",
    },
    // Longhands, because `body` sets its own and those beat `flex`.
    full: { flexBasis: 0, flexGrow: 1, flexShrink: 1, minHeight: 0 },
    handleArea: {
      alignItems: "center",
      height: 24,
      justifyContent: "center",
      zIndex: 1, // The header tucks under the handle.
      // A mouse drag that selects text would cancel the gesture.
      ...webStyle({ cursor: "grab", touchAction: "none", userSelect: "none" }),
    },
    handle: {
      backgroundColor: colors.borderStrong,
      borderRadius: radii.full,
      height: 4,
      width: 36,
    },
    header: { marginTop: -getDensityScale(density).space(spacing.lg) },
    body: { flexGrow: 0, flexShrink: 1 },
    bodyContent: {
      paddingBottom: getDensityScale(density).space(spacing.xl),
      paddingHorizontal: getDensityScale(density).space(spacing.xl),
    },
  }),
);
