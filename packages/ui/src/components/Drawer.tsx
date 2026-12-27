import { useRef, useState } from "react";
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
import {
  DrawerFrameContext,
  type DrawerExpandProps,
  type DrawerWidth,
} from "../platform/DrawerFrame";
import { OverlayLayer } from "../platform/OverlayLayer";
import { Portal } from "../platform/PortalProvider";
import { padForInsets, useInsets, type Insets } from "../platform/useInsets";
import { useControllableState } from "../platform/useControllableState";
import { useCssTransition } from "../platform/useMotion";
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
import { ExpandButton } from "./drawerExpand";
import {
  Backdrop,
  leaving,
  OverlayFooter,
  OverlayHeader,
} from "./overlayParts";

const drawerWidth = 460;

export type DrawerProps = PanelProps & DrawerExpandProps;

/** Slides over from the right on wide screens; a bottom sheet on phones. */
export const Drawer = ({
  expandable = false,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  onExpand,
  expandHref,
  expandLabel,
  collapseLabel,
  ...props
}: DrawerProps) => {
  const { isWide } = useResponsive();
  return (
    <GuardedPanel
      {...props}
      render={(plain) =>
        isWide ? (
          <PageTheme>
            <SidePanel
              {...plain}
              expand={{
                expandable,
                expanded,
                defaultExpanded,
                onExpandedChange,
                onExpand,
                expandHref,
                expandLabel,
                collapseLabel,
              }}
            />
          </PageTheme>
        ) : (
          <PlainSheet {...plain} />
        )
      }
    />
  );
};

type SidePanelProps = PlainPanelProps & { expand: DrawerExpandProps };

const SidePanel = (props: SidePanelProps) => {
  const { visible, onClose, dismissKeyboardOnOpen, id } = props;
  const disclosure = useDisclosure({
    id,
    isOpen: visible,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
    closeOnEscape: false, // OverlayLayer does this with the focus trap.
    dismissKeyboardOnOpen,
  });
  // Read here, because a phone draws the panel at the root of the app.
  const insets = useInsets();
  const { mounted, progress } = usePresence(visible, { enter: "slow" });
  if (!mounted) return null;
  return (
    <Portal>
      <OpenPanel
        {...props}
        disclosure={disclosure}
        insets={insets}
        progress={progress}
      />
    </Portal>
  );
};

/** Goes away with the closed drawer, so the next opening starts at its first width. */
const OpenPanel = ({
  visible,
  title,
  description,
  headerAccessory,
  children,
  footer,
  scrollable = true,
  hideHeader = false,
  styles: slotStyles,
  style,
  expand: {
    expandable = false,
    expanded,
    defaultExpanded = false,
    onExpandedChange,
    ...expandAction
  },
  disclosure: { close, getOverlayProps },
  insets,
  progress,
}: SidePanelProps & {
  insets: Insets;
  disclosure: ReturnType<typeof useDisclosure>;
  progress: Animated.Value;
}) => {
  const styles = useStyles();
  const slot = useSlots("Drawer", slotStyles);
  const { width: windowWidth } = useResponsive();
  const isKeyboardVisible = useKeyboardVisible();
  const containerRef = useRef<ViewInstance>(null);
  const [ownExpanded, setOwnExpanded] = useControllableState(
    expanded,
    defaultExpanded,
    onExpandedChange,
  );
  // Content with its own header, such as a RecordDetailView, may decide instead.
  const [claimed, claim] = useState<DrawerWidth | null>(null);
  const width = claimed ?? {
    expanded: ownExpanded,
    setExpanded: setOwnExpanded,
  };
  const isExpanded = width.expanded;
  const hasButton = expandable && !hideHeader;
  const widthTransition = useCssTransition("width", "normal");
  return (
    <>
      <Backdrop
        progress={progress}
        visible={visible}
        onPress={close}
        style={slot("backdrop")}
      />
      <Animated.View
        style={[
          styles.motion,
          widthTransition,
          isExpanded && styles.motionExpanded,
          {
            transform: [
              {
                translateX: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [isExpanded ? windowWidth : drawerWidth, 0],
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
            style={padForInsets(
              [
                slot("root", styles.panel, style),
                isExpanded && styles.panelExpanded,
              ],
              {
                top: insets.top,
                right: insets.right,
                bottom: isKeyboardVisible ? 0 : insets.bottom,
                left: isExpanded ? insets.left : 0,
              },
            )}
          >
            {!hideHeader && (
              <OverlayHeader
                title={title}
                description={description}
                accessory={headerAccessory}
                expandButton={
                  hasButton && <ExpandButton {...expandAction} {...width} />
                }
                onClose={close}
                slot={slot}
              />
            )}
            <DrawerFrameContext.Provider
              value={{ ...expandAction, ...width, hasButton, claim }}
            >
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
            </DrawerFrameContext.Provider>
            {footer && <OverlayFooter slot={slot}>{footer}</OverlayFooter>}
          </View>
        </KeyboardAvoidingView>
      </Animated.View>
    </>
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
    motionExpanded: { width: "100%" },
    // It touches every edge of the window, so it needs no edge of its own.
    panelExpanded: {
      borderLeftWidth: 0,
      borderRadius: 0,
      maxWidth: "100%",
      width: "100%",
      ...getShadowStyle(shadows.none),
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
