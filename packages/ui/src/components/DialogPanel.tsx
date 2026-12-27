import { useRef, type ReactNode } from "react";
import {
  Animated,
  KeyboardAvoidingView,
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
import { Portal } from "../platform/PortalProvider";
import { useInsets } from "../platform/useInsets";
import { OverlayLayer } from "../platform/OverlayLayer";
import { usePresence } from "../platform/usePresence";
import { isWeb, noOutline } from "../platform/web";
import { useDisclosure } from "../hooks/useDisclosure";
import { useSlots, type SlotProps } from "../theme/slots";
import { getShadowStyle } from "../theme/shadowStyle";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { PageTheme } from "../theme/ThemeRegion";
import { getDensityScale } from "../tokens/density";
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
  size?: "sm" | "md" | "lg";
  /** Blocks Escape, backdrop and close-button dismissal while work runs. */
  busy?: boolean;
  /** Closes the phone keyboard on open. Turn it off to keep someone typing. */
  dismissKeyboardOnOpen?: boolean;
  role?: "dialog" | "alertdialog";
  /** Links the panel to its trigger. Pass `useDisclosure().id`. */
  id?: string;
};

const maxWidths = { sm: 440, md: 560, lg: 720 } as const;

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
          {
            paddingTop: insets.top + spacing.lg,
            paddingBottom: (isKeyboardVisible ? 0 : insets.bottom) + spacing.lg,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.motion,
            {
              maxWidth: maxWidths[size],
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
            style={slot("root", styles.panel, style)}
          >
            <OverlayHeader
              title={title}
              description={description}
              onClose={close}
              closeDisabled={busy}
              slot={slot}
            />
            {children && (
              <KeyboardFrameContext.Provider value={movingKeyboardFrame}>
                <ScrollView
                  style={styles.body}
                  contentContainerStyle={slot("body", styles.bodyContent)}
                  {...keyboardScrollProps}
                >
                  {children}
                </ScrollView>
              </KeyboardFrameContext.Provider>
            )}
            {footer && <OverlayFooter slot={slot}>{footer}</OverlayFooter>}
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
    motion: { flexShrink: 1, width: "100%" },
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
    bodyContent: {
      paddingBottom: getDensityScale(density).space(spacing.xl),
      paddingHorizontal: getDensityScale(density).space(spacing.xl),
    },
  }),
);
