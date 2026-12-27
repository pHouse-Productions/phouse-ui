import { useRef, type ReactNode, type Ref } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
  type ViewInstance,
} from "react-native";
import { keyboardScrollProps, useKeyboardVisible } from "../keyboard/keyboard";
import {
  KeyboardFrameContext,
  movingKeyboardFrame,
} from "../keyboard/KeyboardFrame";
import { Portal } from "../platform/PortalProvider";
import { padForInsets, useInsets } from "../platform/useInsets";
import { OverlayLayer } from "../platform/OverlayLayer";
import { usePresence } from "../platform/usePresence";
import { useResponsive } from "../platform/useResponsive";
import { isWeb, noOutline } from "../platform/web";
import { useDisclosure } from "../hooks/useDisclosure";
import { useSlots, type SlotProps } from "../theme/slots";
import { getShadowStyle } from "../theme/shadowStyle";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { PageTheme } from "../theme/ThemeRegion";
import { getDensityScale } from "../tokens/density";
import { Collapsible } from "./Collapsible";
import {
  Backdrop,
  leaving,
  OverlayFooter,
  OverlayHeader,
} from "./overlayParts";

export type DialogPanelProps = SlotProps<"Dialog"> & {
  visible: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  /** Actions in reading order: secondary first, primary last. */
  footer?: ReactNode;
  /** Dismissible notice tray docked cleanly above the footer. */
  noticeTray?: ReactNode;
  /** Swappable non-modal docked composer or bar replacing the footer slot. */
  footerDock?: ReactNode;
  /** Ref forwarded to the dialog body ScrollView. */
  scrollRef?: Ref<ScrollViewInstance>;
  /** Set false while an embedded drawing or signature pad captures gestures. */
  scrollEnabled?: boolean;
  /**
   * `full` covers the whole screen on phones. On wider screens it leaves a margin
   * around it. Its height never follows its content.
   */
  size?: "sm" | "md" | "lg" | "full";
  /** Blocks Escape, backdrop and close-button dismissal while work runs. */
  busy?: boolean;
  /** Closes the phone keyboard on open. Turn it off to keep someone typing. */
  dismissKeyboardOnOpen?: boolean;
  role?: "dialog" | "alertdialog";
  /** Links the panel to its trigger. Pass `useDisclosure().id`. */
  id?: string;
};

const maxWidths = { sm: 440, md: 560, lg: 720, full: 1440 } as const;

/** A dialog that never asks before it closes. `Dialog` adds that. */
export const DialogPanel = (props: DialogPanelProps) => (
  <PageTheme>
    <Panel {...props} />
  </PageTheme>
);

const Panel = ({
  visible,
  onClose,
  title,
  description,
  children,
  footer,
  noticeTray,
  footerDock,
  scrollRef,
  scrollEnabled = true,
  size = "md",
  busy = false,
  dismissKeyboardOnOpen,
  role = "dialog",
  id,
  styles: slotStyles,
  style,
}: DialogPanelProps) => {
  const styles = useStyles();
  const slot = useSlots("Dialog", slotStyles);
  const { motion, spacing } = useTheme();
  const insets = useInsets();
  const { isWide } = useResponsive();
  const isFull = size === "full";
  const coversScreen = isFull && !isWide;
  const isKeyboardVisible = useKeyboardVisible();
  const containerRef = useRef<ViewInstance>(null);
  const { mounted, progress } = usePresence(visible);
  const { close, getOverlayProps } = useDisclosure({
    id,
    isOpen: visible,
    onOpenChange: (open) => {
      if (!open && !busy) onClose();
    },
    closeOnEscape: false, // OverlayLayer does this with the focus trap.
    dismissKeyboardOnOpen,
  });
  if (!mounted) return null;
  const bottomInset = isKeyboardVisible ? 0 : insets.bottom;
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
        style={[
          styles.frame,
          coversScreen
            ? styles.frameCovering
            : !isFull && {
                paddingTop: insets.top + spacing.lg,
                paddingBottom: bottomInset + spacing.lg,
              },
        ]}
      >
        <Animated.View
          style={[
            styles.motion,
            isFull && styles.motionFull,
            // A margin, because the keyboard takes over the padding of the frame.
            isFull &&
              !coversScreen && {
                marginTop: insets.top + spacing.xl,
                marginBottom: bottomInset + spacing.xl,
              },
            {
              maxWidth: coversScreen ? undefined : maxWidths[size],
              opacity: progress,
              transform: [
                {
                  translateY: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [motion.distance.slide, 0],
                  }),
                },
                {
                  scale: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [motion.scale.dialog, 1],
                  }),
                },
              ],
            },
            !visible && leaving,
          ]}
        >
          <OverlayLayer
            visible={visible}
            onDismiss={close}
            containerRef={containerRef}
          />
          <View
            {...getOverlayProps({ role, modal: true, "aria-label": title })}
            ref={containerRef}
            style={
              coversScreen
                ? padForInsets(
                    slot("root", [styles.panel, styles.panelCovering], style),
                    { ...insets, bottom: bottomInset },
                  )
                : slot("root", [styles.panel, isFull && styles.fill], style)
            }
          >
            <OverlayHeader
              title={title}
              description={description}
              onClose={close}
              closeDisabled={busy}
              slot={slot}
            />
            {(children || isFull) && (
              <KeyboardFrameContext.Provider value={movingKeyboardFrame}>
                <ScrollView
                  ref={scrollRef}
                  scrollEnabled={scrollEnabled}
                  style={isFull ? styles.bodyFull : styles.body}
                  contentContainerStyle={slot("body", [
                    styles.bodyContent,
                    isFull && styles.bodyContentFull,
                  ])}
                  {...keyboardScrollProps}
                >
                  {children}
                </ScrollView>
              </KeyboardFrameContext.Provider>
            )}
            <Collapsible open={Boolean(noticeTray)} unmountOnCollapse>
              {noticeTray && (
                <View
                  style={slot("noticeTray", styles.noticeTray)}
                  testID="dialog-notice-tray"
                >
                  {noticeTray}
                </View>
              )}
            </Collapsible>
            {footerDock ? (
              <View
                style={slot(["footer", "footerDock"], styles.footerDock)}
                testID="dialog-footer-dock"
              >
                {footerDock}
              </View>
            ) : (
              footer && <OverlayFooter slot={slot}>{footer}</OverlayFooter>
            )}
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
      justifyContent: "center",
      paddingHorizontal: spacing.lg,
      pointerEvents: "box-none",
    },
    frameCovering: { paddingHorizontal: 0 },
    motion: { flexShrink: 1, width: "100%" },
    motionFull: { flexGrow: 1, minHeight: 0 },
    fill: { flex: 1, minHeight: 0 },
    // The screen's own edges are the frame here.
    panelCovering: {
      borderRadius: 0,
      borderWidth: 0,
      flex: 1,
      minHeight: 0,
      ...getShadowStyle(shadows.none),
    },
    panel: {
      backgroundColor: colors.surfaceRaised,
      borderColor: colors.border,
      borderRadius: radii.lg,
      borderWidth: borders.width,
      ...getShadowStyle(shadows.lg),
      flexShrink: 1,
      ...noOutline,
      overflow: "hidden",
    },
    body: { flexGrow: 0, flexShrink: 1 },
    // Takes what the header and footer leave, so the footer stays at the bottom.
    bodyFull: { flexBasis: 0, flexGrow: 1, flexShrink: 1, minHeight: 0 },
    bodyContentFull: { flexGrow: 1 },
    bodyContent: {
      paddingBottom: getDensityScale(density).space(spacing.xl),
      paddingHorizontal: getDensityScale(density).space(spacing.xl),
    },
    noticeTray: {
      backgroundColor: colors.surfaceSubtle,
      borderTopColor: colors.border,
      borderTopWidth: borders.width,
      flexShrink: 0,
      paddingHorizontal: getDensityScale(density).space(spacing.xl),
      paddingVertical: getDensityScale(density).space(spacing.md),
    },
    footerDock: {
      alignSelf: "stretch",
      borderTopColor: colors.border,
      borderTopWidth: borders.width,
      flexShrink: 0,
      paddingHorizontal: getDensityScale(density).space(spacing.xl),
      paddingVertical: getDensityScale(density).space(spacing.lg),
    },
  }),
);
