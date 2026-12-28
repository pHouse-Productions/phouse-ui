import { useContext, useLayoutEffect, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  ScrollView,
  View,
  type ViewInstance,
} from "react-native";
import {
  keyboardScrollProps,
  useKeyboardLift,
  useKeyboardVisible,
} from "../keyboard/keyboard";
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
import { useSlots, type SlotResolver } from "../theme/slots";
import { getShadowStyle } from "../theme/shadowStyle";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { PageTheme } from "../theme/ThemeRegion";
import { getDensityScale } from "../tokens/density";
import {
  GuardedPanel,
  PlainSheet,
  type PanelProps,
  type PlainPanelProps,
} from "./BottomSheet";
import { ExpandButton } from "./drawerExpand";
import { Backdrop, leaving, OverlayDock, OverlayHeader } from "./overlayParts";
import { Presence } from "./Presence";

const drawerWidth = 460;

export type DrawerProps = PanelProps &
  DrawerExpandProps & {
    width?: number;
    docked?: boolean;
  };

/** Slides over from the right on wide screens; a bottom sheet on phones. */
export const Drawer = ({
  width = drawerWidth,
  docked = false,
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
  const expand = {
    expandable,
    expanded,
    defaultExpanded,
    onExpandedChange,
    onExpand,
    expandHref,
    expandLabel,
    collapseLabel,
  };
  return (
    <GuardedPanel
      {...props}
      render={(plain) =>
        isWide ? (
          docked ? (
            <DockedPanel {...plain} width={width} expand={expand} />
          ) : (
            <PageTheme>
              <SidePanel {...plain} width={width} expand={expand} />
            </PageTheme>
          )
        ) : (
          <PlainSheet {...plain} />
        )
      }
    />
  );
};

type SidePanelProps = PlainPanelProps & {
  width: number;
  expand: DrawerExpandProps;
};

const useDrawerExpand = ({
  expandable = false,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  ...expandAction
}: DrawerExpandProps) => {
  const [ownExpanded, setOwnExpanded] = useControllableState(
    expanded,
    defaultExpanded,
    onExpandedChange,
  );
  const [claimed, claim] = useState<DrawerWidth | null>(null);
  return {
    expandable,
    expandAction,
    width: claimed ?? { expanded: ownExpanded, setExpanded: setOwnExpanded },
    claim,
  };
};

const DrawerBody = ({
  plain,
  onClose,
  slot,
  frame,
}: {
  plain: PlainPanelProps;
  onClose: () => void;
  slot: SlotResolver<"Drawer">;
  frame: ReturnType<typeof useDrawerExpand>;
}) => {
  const styles = useStyles();
  const { expandable, expandAction, width, claim } = frame;
  const hasButton = expandable && !plain.hideHeader;
  return (
    <>
      {!plain.hideHeader && (
        <OverlayHeader
          title={plain.title}
          description={plain.description}
          accessory={plain.headerAccessory}
          expandButton={
            hasButton && <ExpandButton {...expandAction} {...width} />
          }
          onClose={onClose}
          slot={slot}
        />
      )}
      <DrawerFrameContext.Provider
        value={{ ...expandAction, ...width, hasButton, claim }}
      >
        <KeyboardFrameContext.Provider value={movingKeyboardFrame}>
          {plain.scrollable !== false ? (
            <ScrollView
              ref={plain.scrollRef}
              scrollEnabled={plain.scrollEnabled ?? true}
              style={styles.body}
              contentContainerStyle={slot("body", styles.bodyContent)}
              {...keyboardScrollProps}
            >
              {plain.children}
            </ScrollView>
          ) : (
            <View style={slot("body", styles.body)}>{plain.children}</View>
          )}
        </KeyboardFrameContext.Provider>
      </DrawerFrameContext.Provider>
      <OverlayDock
        footer={plain.footer}
        noticeTray={plain.noticeTray}
        footerDock={plain.footerDock}
        slot={slot}
        name="drawer"
      />
    </>
  );
};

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
const OpenPanel = (
  props: SidePanelProps & {
    insets: Insets;
    disclosure: ReturnType<typeof useDisclosure>;
    progress: Animated.Value;
  },
) => {
  const {
    visible,
    width: panelWidth,
    title,
    styles: slotStyles,
    style,
    expand,
    disclosure: { close, getOverlayProps },
    insets,
    progress,
  } = props;
  const styles = useStyles();
  const slot = useSlots("Drawer", slotStyles);
  const { width: windowWidth } = useResponsive();
  const isKeyboardVisible = useKeyboardVisible();
  const containerRef = useRef<ViewInstance>(null);
  const frame = useDrawerExpand(expand);
  const isExpanded = frame.width.expanded;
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
          { width: panelWidth },
          widthTransition,
          isExpanded && styles.motionExpanded,
          {
            transform: [
              {
                translateX: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [isExpanded ? windowWidth : panelWidth, 0],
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
            <DrawerBody
              plain={props}
              onClose={close}
              slot={slot}
              frame={frame}
            />
          </View>
        </KeyboardAvoidingView>
      </Animated.View>
    </>
  );
};

const DockedPanel = (props: SidePanelProps) => {
  const styles = useStyles();
  const { motion } = useTheme();
  const [frameExpanded, setFrameExpanded] = useState(false);
  const widthTransition = useCssTransition("width", "normal");
  return (
    <Presence
      visible={props.visible}
      duration="slow"
      from={{
        opacity: 0,
        translateX: Math.min(props.width, motion.distance.slide * 6),
      }}
      style={[
        styles.dockedMotion,
        widthTransition,
        { width: props.width },
        frameExpanded && styles.dockedExpanded,
        !props.visible && styles.dockedLeaving,
      ]}
    >
      <DockedContent {...props} onFrameExpanded={setFrameExpanded} />
    </Presence>
  );
};

const DockedContent = (
  props: SidePanelProps & { onFrameExpanded: (expanded: boolean) => void },
) => {
  const styles = useStyles();
  const slot = useSlots("Drawer", props.styles);
  const frame = useDrawerExpand(props.expand);
  const isExpanded = frame.width.expanded;
  const insets = useInsets();
  const containerRef = useRef<ViewInstance>(null);
  const { isVisible, lift } = useKeyboardLift(containerRef);
  const outer = useContext(KeyboardFrameContext);
  const bottom = outer ? 0 : isVisible ? lift : insets.bottom;
  useLayoutEffect(() => {
    props.onFrameExpanded(isExpanded);
    return () => props.onFrameExpanded(false);
  }, [isExpanded, props.onFrameExpanded]);
  return (
    <View
      ref={containerRef}
      role="complementary"
      aria-label={props.title}
      testID="docked-drawer"
      style={padForInsets(
        [
          slot("root", styles.dockedPanel, props.style),
          isExpanded && styles.panelExpanded,
        ],
        { bottom },
      )}
    >
      <DrawerBody
        plain={props}
        onClose={props.onClose}
        slot={slot}
        frame={frame}
      />
    </View>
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
    dockedMotion: { flexShrink: 0, maxWidth: "100%", minHeight: 0 },
    dockedLeaving: { bottom: 0, position: "absolute", right: 0, top: 0 },
    dockedExpanded: {
      bottom: 0,
      left: 0,
      position: "absolute",
      right: 0,
      top: 0,
      width: "100%",
      zIndex: 10,
    },
    dockedPanel: {
      backgroundColor: colors.surfaceRaised,
      borderLeftColor: colors.border,
      borderLeftWidth: borders.width,
      flex: 1,
      minHeight: 0,
      ...noOutline,
    },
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
