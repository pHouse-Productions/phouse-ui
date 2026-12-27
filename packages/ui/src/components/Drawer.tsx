import { useRef } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  ScrollView,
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
import { useResponsive } from "../platform/useResponsive";
import { isWeb, noOutline } from "../platform/web";
import { useDisclosure } from "../hooks/useDisclosure";
import { useSlots } from "../theme/slots";
import { getShadowStyle } from "../theme/shadowStyle";
import { createThemedStyles } from "../theme/ThemeProvider";
import { PageTheme } from "../theme/ThemeRegion";
import { getDensityScale } from "../tokens/density";
import {
  GuardedPanel,
  PlainSheet,
  type PanelProps,
  type PlainPanelProps,
} from "./BottomSheet";
import {
  Backdrop,
  leaving,
  OverlayFooter,
  OverlayHeader,
} from "./overlayParts";

const drawerWidth = 460;

/** Slides over from the right on wide screens; a bottom sheet on phones. */
export const Drawer = (props: PanelProps) => {
  const { isWide } = useResponsive();
  return (
    <GuardedPanel
      {...props}
      render={(plain) =>
        isWide ? (
          <PageTheme>
            <SidePanel {...plain} />
          </PageTheme>
        ) : (
          <PlainSheet {...plain} />
        )
      }
    />
  );
};

const SidePanel = ({
  visible,
  onClose,
  title,
  description,
  headerAccessory,
  children,
  footer,
  scrollable = true,
  hideHeader = false,
  dismissKeyboardOnOpen,
  id,
  styles: slotStyles,
  style,
}: PlainPanelProps) => {
  const styles = useStyles();
  const slot = useSlots("Drawer", slotStyles);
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
  const containerRef = useRef<ViewInstance>(null);
  const { mounted, progress } = usePresence(visible, { enter: "slow" });
  if (!mounted) return null;
  return (
    <Portal>
      <Backdrop
        progress={progress}
        visible={visible}
        onPress={close}
        style={slot("backdrop")}
      />
      <Animated.View
        style={[
          styles.motion,
          {
            transform: [
              {
                translateX: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [drawerWidth, 0],
                  // Past its place it would leave a gap at the edge.
                  extrapolateRight: "clamp",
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
        <KeyboardAvoidingView
          behavior={isWeb ? undefined : "padding"}
          style={styles.avoid}
        >
          <View
            {...getOverlayProps({
              role: "dialog",
              modal: true,
              "aria-label": title,
            })}
            ref={containerRef}
            testID="side-drawer"
            style={padForInsets(slot("root", styles.panel, style), {
              top: insets.top,
              right: insets.right,
              bottom: isKeyboardVisible ? 0 : insets.bottom,
            })}
          >
            {!hideHeader && (
              <OverlayHeader
                title={title}
                description={description}
                accessory={headerAccessory}
                onClose={close}
                slot={slot}
              />
            )}
            <KeyboardFrameContext.Provider value={movingKeyboardFrame}>
              {scrollable ? (
                <ScrollView
                  style={styles.body}
                  contentContainerStyle={slot("body", styles.bodyContent)}
                  {...keyboardScrollProps}
                >
                  {children}
                </ScrollView>
              ) : (
                <View style={slot("body", styles.body)}>{children}</View>
              )}
            </KeyboardFrameContext.Provider>
            {footer && <OverlayFooter slot={slot}>{footer}</OverlayFooter>}
          </View>
        </KeyboardAvoidingView>
      </Animated.View>
    </Portal>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, shadows, spacing }) => ({
    motion: {
      bottom: 0,
      maxWidth: "100%",
      position: "absolute",
      right: 0,
      top: 0,
      width: drawerWidth,
    },
    panel: {
      backgroundColor: colors.surfaceRaised,
      borderLeftColor: colors.border,
      borderLeftWidth: borders.width,
      ...getShadowStyle(shadows.lg),
      flex: 1,
      ...noOutline,
    },
    avoid: { flex: 1 },
    body: { flex: 1, minHeight: 0 },
    bodyContent: {
      paddingBottom: getDensityScale(density).space(spacing.xl),
      paddingHorizontal: getDensityScale(density).space(spacing.xl),
    },
  }),
);
