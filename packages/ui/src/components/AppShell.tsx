import Menu from "lucide-react-native/icons/menu";
import PanelLeftClose from "lucide-react-native/icons/panel-left-close";
import PanelLeftOpen from "lucide-react-native/icons/panel-left-open";
import X from "lucide-react-native/icons/x";
import {
  useEffect,
  useEffectEvent,
  useRef,
  type ReactNode,
  type Ref,
} from "react";
import {
  Animated,
  StyleSheet,
  View,
  type ViewInstance,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { OverlayLayer } from "../platform/OverlayLayer";
import { Portal } from "../platform/PortalProvider";
import { useControllableState } from "../platform/useControllableState";
import { padForInsets, useInsets } from "../platform/useInsets";
import { usePresence } from "../platform/usePresence";
import { useResponsive } from "../platform/useResponsive";
import { noOutline } from "../platform/web";
import { useDisclosure, type Disclosure } from "../hooks/useDisclosure";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { getShadowStyle } from "../theme/shadowStyle";
import { createThemedStyles } from "../theme/ThemeProvider";
import { ThemeRegion } from "../theme/ThemeRegion";
import { getDensityScale } from "../tokens/density";
import { IconButton } from "./IconButton";
import { Backdrop, leaving } from "./overlayParts";
import { SideMenu, useRailTransition, type SideMenuProps } from "./SideMenu";
import { resolveShellLayout, type AppShellMode } from "./sideMenuModel";
import { Text } from "./Text";

export type AppShellProps = Omit<
  SideMenuProps,
  "collapsed" | "headerAction" | "roomy" | "styles" | "style"
> &
  SlotProps<"AppShell"> & {
    /** Slot styles for the menu inside the shell. */
    menuStyles?: SideMenuProps["styles"];
    children: ReactNode;
    mode?: AppShellMode;
    /** Top bar text. The sidebar layout has a top bar only with this or `actions`. */
    title?: string;
    /** Right side of the top bar. */
    actions?: ReactNode;
    /** Controls the drawer. Leave it out to let the shell own it. */
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** Closes the drawer after an item is chosen. */
    closeOnSelect?: boolean;
    /** Closes the phone keyboard when the drawer opens. Defaults to true. */
    dismissKeyboardOnOpen?: boolean;
    /** Adds a button that shrinks the sidebar to an icon rail. */
    collapsible?: boolean;
    collapsed?: boolean;
    defaultCollapsed?: boolean;
    onCollapsedChange?: (collapsed: boolean) => void;
  };

const sidebarWidth = 248;
const railWidth = 64;
const drawerWidth = 300;

/** App frame with a sidebar on wide screens and a hamburger menu on narrow ones. */
export const AppShell = ({
  children,
  mode = "responsive",
  title,
  actions,
  open,
  defaultOpen = false,
  onOpenChange,
  closeOnSelect = true,
  dismissKeyboardOnOpen,
  collapsible = false,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  onSelectItem,
  styles: slotStyles,
  style,
  menuStyles,
  ...menuProps
}: AppShellProps) => {
  const styles = useStyles();
  const slot = useSlots("AppShell", slotStyles);
  const menu = { ...menuProps, onSelectItem, styles: menuStyles };
  const insets = useInsets();
  const { isDesktop, touch } = useResponsive();
  const drawer = useDisclosure({
    isOpen: open,
    defaultOpen,
    onOpenChange,
    closeOnEscape: false, // OverlayLayer does this with the focus trap.
    dismissKeyboardOnOpen,
  });
  const [isCollapsed, setCollapsed] = useControllableState(
    collapsed,
    defaultCollapsed,
    onCollapsedChange,
  );
  const hasSidebar = resolveShellLayout(mode, isDesktop) === "sidebar";
  const hasTopBar = !hasSidebar || Boolean(title) || Boolean(actions);
  const isRail = collapsible && isCollapsed;

  // A drawer left open must not reappear when the window narrows again.
  const closeForSidebar = useEffectEvent(() => {
    if (drawer.isOpen) drawer.close();
  });
  useEffect(() => {
    if (hasSidebar) closeForSidebar();
  }, [hasSidebar]);

  return (
    <View style={slot("root", styles.shell, style)}>
      {hasSidebar ? (
        <Sidebar isRail={isRail} slot={slot}>
          <SideMenu
            {...menu}
            collapsed={isRail}
            headerAction={
              collapsible && (
                <IconButton
                  icon={isRail ? PanelLeftOpen : PanelLeftClose}
                  aria-label={
                    isRail ? "Expand navigation" : "Collapse navigation"
                  }
                  aria-expanded={!isRail}
                  onPress={() => setCollapsed(!isRail)}
                  testID="app-shell-collapse"
                />
              )
            }
          />
        </Sidebar>
      ) : (
        <MenuDrawer drawer={drawer} slot={slot}>
          <SideMenu
            {...menu}
            roomy
            onSelectItem={(item) => {
              onSelectItem?.(item);
              if (closeOnSelect) drawer.close();
            }}
            headerAction={
              <IconButton
                icon={X}
                size={touch ? "md" : "lg"}
                aria-label="Close navigation menu"
                onPress={drawer.close}
                testID="app-shell-close"
              />
            }
          />
        </MenuDrawer>
      )}
      <View style={styles.column}>
        {hasTopBar && (
          <TopBar hasSidebar={hasSidebar} slot={slot}>
            {!hasSidebar && (
              // Large on pointer layouts too, so the target never drops below 44px.
              <IconButton
                icon={Menu}
                size={touch ? "md" : "lg"}
                aria-label="Open navigation menu"
                {...drawer.getTriggerProps()}
                testID="app-shell-menu"
              />
            )}
            <View style={styles.title}>
              {title && (
                <Text
                  variant="label"
                  numberOfLines={1}
                  testID="app-shell-title"
                  style={slot("title")}
                >
                  {title}
                </Text>
              )}
            </View>
            {actions}
          </TopBar>
        )}
        <View
          role="main"
          style={padForInsets(slot("main", styles.main), {
            top: hasTopBar ? 0 : insets.top,
          })}
        >
          {children}
        </View>
      </View>
    </View>
  );
};

type FrameProps = { slot: SlotResolver<"AppShell">; children: ReactNode };

type SidebarProps = FrameProps & { isRail: boolean };

const Sidebar = (props: SidebarProps) => (
  <ThemeRegion name="menu">
    <SidebarFrame {...props} />
  </ThemeRegion>
);

const SidebarFrame = ({ isRail, slot, children }: SidebarProps) => {
  const styles = useStyles();
  const insets = useInsets();
  const { isRail: isSettledRail, labels } = useRailTransition(isRail);
  const getFrame = (rail: boolean): ViewStyle =>
    StyleSheet.flatten(
      padForInsets(
        slot(
          ["sidebar", !rail && "sidebarExpanded"],
          [
            styles.sidebar,
            { width: (rail ? railWidth : sidebarWidth) + insets.left },
          ],
        ),
        { ...insets, right: 0 },
      ),
    ) ?? {};
  const wide = getFrame(false);
  const narrow = getFrame(true);
  // A theme may set another width. One that is not in pixels just changes.
  const canGlide =
    typeof wide.width === "number" && typeof narrow.width === "number";
  return (
    <Animated.View
      testID="app-shell-sidebar"
      style={[
        isRail ? narrow : wide,
        canGlide && {
          width: labels.interpolate({
            inputRange: [0, 1],
            outputRange: [Number(narrow.width), Number(wide.width)],
            // A bouncy curve may open too far, but never pinches the rail.
            extrapolateLeft: "clamp",
          }),
        },
      ]}
    >
      {/* The menu keeps its full width on the way, so no text wraps or shifts. */}
      <View style={styles.sidebarClip}>
        <View
          style={[
            styles.sidebarContent,
            canGlide && !isSettledRail && { width: getInnerWidth(wide) },
          ]}
        >
          {children}
        </View>
      </View>
    </Animated.View>
  );
};

/** The room inside a box with a width in pixels. */
const getInnerWidth = (box: ViewStyle): number => {
  const pick = (...sizes: unknown[]) =>
    Number(sizes.find((size) => typeof size === "number") ?? 0);
  return (
    Number(box.width) -
    pick(box.borderLeftWidth, box.borderWidth) -
    pick(box.borderRightWidth, box.borderWidth) -
    pick(box.paddingLeft, box.paddingHorizontal, box.padding) -
    pick(box.paddingRight, box.paddingHorizontal, box.padding)
  );
};

type TopBarProps = FrameProps & { hasSidebar: boolean };

const TopBar = (props: TopBarProps) => (
  <ThemeRegion name="topBar">
    <TopBarFrame {...props} />
  </ThemeRegion>
);

const TopBarFrame = ({ hasSidebar, slot, children }: TopBarProps) => {
  const styles = useStyles();
  const insets = useInsets();
  return (
    <View
      role="banner"
      // Padding keeps the bar's surface and hairline edge to edge.
      style={padForInsets(
        slot("topBar", [
          styles.topBar,
          hasSidebar ? styles.topBarWide : styles.topBarNarrow,
        ]),
        {
          top: insets.top,
          right: insets.right,
          left: hasSidebar ? 0 : insets.left,
        },
      )}
    >
      {children}
    </View>
  );
};

const MenuDrawer = ({
  drawer,
  slot,
  children,
}: {
  drawer: Disclosure;
  slot: SlotResolver<"AppShell">;
  children: ReactNode;
}) => {
  const styles = useStyles();
  const containerRef = useRef<ViewInstance>(null);
  const { mounted, progress } = usePresence(drawer.isOpen, {
    enter: "slow",
  });
  if (!mounted) return null;
  return (
    <Portal>
      <Backdrop
        progress={progress}
        visible={drawer.isOpen}
        onPress={drawer.close}
        style={slot("backdrop")}
      />
      <Animated.View
        style={[
          styles.drawer,
          {
            transform: [
              {
                translateX: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-drawerWidth, 0],
                  extrapolateRight: "clamp",
                }),
              },
            ],
          },
          !drawer.isOpen && leaving,
        ]}
      >
        <OverlayLayer
          visible={drawer.isOpen}
          onDismiss={drawer.close}
          containerRef={containerRef}
        />
        <DrawerFrame
          {...drawer.getOverlayProps({
            role: "dialog",
            modal: true,
            "aria-label": "Navigation menu",
          })}
          ref={containerRef}
          slot={slot}
        >
          {children}
        </DrawerFrame>
      </Animated.View>
    </Portal>
  );
};

type DrawerFrameProps = FrameProps & ViewProps & { ref: Ref<ViewInstance> };

const DrawerFrame = (props: DrawerFrameProps) => (
  <ThemeRegion name="menu">
    <DrawerPanel {...props} />
  </ThemeRegion>
);

const DrawerPanel = ({ slot, children, ...props }: DrawerFrameProps) => {
  const styles = useStyles();
  const insets = useInsets();
  return (
    <View
      {...props}
      testID="app-shell-drawer"
      style={padForInsets(slot("drawer", styles.drawerPanel), {
        ...insets,
        right: 0,
      })}
    >
      {children}
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, shadows, spacing }) => ({
    shell: { backgroundColor: colors.canvas, flex: 1, flexDirection: "row" },
    sidebar: {
      backgroundColor: colors.surface,
      borderRightColor: colors.border,
      borderRightWidth: borders.width,
      flexShrink: 0,
    },
    sidebarClip: { flex: 1, minHeight: 0, overflow: "hidden" },
    sidebarContent: { flex: 1, minHeight: 0 },
    column: { flex: 1, minWidth: 0 },
    topBar: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderBottomColor: colors.border,
      borderBottomWidth: borders.width,
      flexDirection: "row",
      gap: spacing.sm,
      minHeight: getDensityScale(density).bar,
      paddingVertical: spacing.xs,
    },
    topBarWide: { paddingLeft: spacing.xxl, paddingRight: spacing.lg },
    topBarNarrow: { paddingLeft: spacing.xs, paddingRight: spacing.lg },
    title: { flex: 1, minWidth: 0 },
    main: { flex: 1, minHeight: 0, minWidth: 0 },
    drawer: {
      bottom: 0,
      left: 0,
      maxWidth: drawerWidth,
      position: "absolute",
      top: 0,
      width: "84%",
    },
    drawerPanel: {
      backgroundColor: colors.surfaceRaised,
      borderRightColor: colors.border,
      borderRightWidth: borders.width,
      ...getShadowStyle(shadows.lg),
      flex: 1,
      ...noOutline,
    },
  }),
);
