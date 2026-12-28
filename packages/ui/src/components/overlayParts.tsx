import X from "lucide-react-native/icons/x";
import type { ReactNode, Ref } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type ScrollViewInstance,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useResponsive } from "../platform/useResponsive";
import { webStyle } from "../platform/web";
import type { ComponentSlots } from "../tokens/componentSlots";
import { getDensityScale } from "../tokens/density";
import { createThemedStyles } from "../theme/ThemeProvider";
import { FillButtonsContext } from "./Button";
import { Collapsible } from "./Collapsible";
import { IconButton } from "./IconButton";
import { Heading, Text } from "./Text";

type PanelSharedSlot =
  "header" | "title" | "description" | "footer" | "noticeTray" | "footerDock";

export type PanelDockProps = {
  /** Dismissible notice tray docked cleanly above the footer. */
  noticeTray?: ReactNode;
  /** Swappable non-modal docked composer or bar replacing the footer slot. */
  footerDock?: ReactNode;
  /** Ref forwarded to the panel's body ScrollView. */
  scrollRef?: Ref<ScrollViewInstance>;
  /** Set false while an embedded drawing or signature pad captures gestures. */
  scrollEnabled?: boolean;
};

/**
 * The header and footer slots every panel shares. A panel's own `slot`
 * function fits here, whether it belongs to a dialog, a sheet or a drawer.
 */
export type PanelSlotResolver = <Slot extends PanelSharedSlot>(
  slot: Slot | readonly (Slot | false)[],
  base?: StyleProp<ComponentSlots["Dialog"][Slot]>,
  style?: StyleProp<ComponentSlots["Dialog"][Slot]>,
) => StyleProp<ComponentSlots["Dialog"][Slot]>;

/** A panel on its way out takes no more presses. */
export const leaving: ViewStyle = { pointerEvents: "none" };

export const Backdrop = ({
  progress,
  visible,
  onPress,
  style,
  webAttributes,
}: {
  progress: Animated.Value;
  /** False while it fades out, so a late press goes through it. */
  visible: boolean;
  onPress: () => void;
  /** Slot overrides from the panel that owns it. */
  style?: StyleProp<ViewStyle>;
  /** From `webProps`. */
  webAttributes?: object;
}) => {
  const styles = useStyles();
  return (
    <Animated.View
      {...webAttributes}
      style={[
        styles.backdrop,
        style,
        { opacity: progress },
        !visible && leaving,
      ]}
    >
      <Pressable
        aria-hidden
        tabIndex={-1}
        onPress={onPress}
        style={styles.backdropPress}
        testID="overlay-backdrop"
      />
    </Animated.View>
  );
};

export const OverlayHeader = ({
  title,
  description,
  accessory,
  expandButton,
  onClose,
  closeDisabled,
  slot,
}: {
  title: string;
  description?: string;
  accessory?: ReactNode;
  /** Sits right before the close button. */
  expandButton?: ReactNode;
  onClose: () => void;
  closeDisabled?: boolean;
  slot: PanelSlotResolver;
}) => {
  const styles = useStyles();
  const { touch } = useResponsive();
  return (
    <View style={slot("header", styles.header)}>
      <View style={styles.headerText}>
        <Heading level={2} variant="section" style={slot("title")}>
          {title}
        </Heading>
        {description && (
          <Text tone="muted" style={slot("description")}>
            {description}
          </Text>
        )}
        {accessory}
      </View>
      <View style={[styles.corner, touch ? styles.closeTouch : styles.close]}>
        {expandButton}
        <IconButton
          icon={X}
          size="sm"
          aria-label="Close"
          onPress={onClose}
          disabled={closeDisabled}
        />
      </View>
    </View>
  );
};

/** Trailing actions on wide screens; stacked, primary first, on phones. */
export const ActionRow = ({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) => {
  const { isWide } = useResponsive();
  const styles = useStyles();
  return (
    <FillButtonsContext.Provider value={!isWide}>
      <View style={[isWide ? styles.actionsWide : styles.actionsNarrow, style]}>
        {children}
      </View>
    </FillButtonsContext.Provider>
  );
};

export const OverlayFooter = ({
  children,
  slot,
}: {
  children: ReactNode;
  slot: PanelSlotResolver;
}) => {
  const styles = useStyles();
  return (
    <View style={slot("footer", styles.footer)}>
      <ActionRow>{children}</ActionRow>
    </View>
  );
};

/** The end of a panel: the notice tray, then the dock or else the footer. */
export const OverlayDock = ({
  footer,
  noticeTray,
  footerDock,
  slot,
  name,
}: Pick<PanelDockProps, "noticeTray" | "footerDock"> & {
  footer?: ReactNode;
  slot: PanelSlotResolver;
  /** Starts the test ids, such as "dialog". */
  name: string;
}) => {
  const styles = useStyles();
  return (
    <>
      <Collapsible open={Boolean(noticeTray)} unmountOnCollapse>
        {noticeTray && (
          <View
            style={slot("noticeTray", styles.noticeTray)}
            testID={`${name}-notice-tray`}
          >
            {noticeTray}
          </View>
        )}
      </Collapsible>
      {footerDock ? (
        <View
          style={slot(["footer", "footerDock"], styles.footerDock)}
          testID={`${name}-footer-dock`}
        >
          {footerDock}
        </View>
      ) : (
        footer && <OverlayFooter slot={slot}>{footer}</OverlayFooter>
      )}
    </>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, spacing }) => ({
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: colors.overlay,
      // Keeps its own layer. When a fade ends, Chromium otherwise joins it with the
      // panel's and paints this color twice behind the panel's round corners.
      ...webStyle({ willChange: "opacity" }),
    },
    backdropPress: { flex: 1, cursor: "auto" },
    header: {
      alignItems: "flex-start",
      flexDirection: "row",
      gap: spacing.md,
      paddingBottom: getDensityScale(density).space(spacing.lg),
      paddingHorizontal: getDensityScale(density).space(spacing.xl),
      paddingTop: getDensityScale(density).space(spacing.xl),
    },
    headerText: { flex: 1, gap: spacing.xs },
    actionsWide: {
      alignItems: "center",
      flexDirection: "row",
      gap: spacing.sm,
      justifyContent: "flex-end",
    },
    actionsNarrow: { flexDirection: "column-reverse", gap: spacing.sm },
    corner: { flexDirection: "row" },
    // Center the icon on the title line and align it with the content edge.
    close: { marginRight: -spacing.sm, marginTop: -spacing.xs },
    closeTouch: { marginRight: -14, marginTop: -10 },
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
    footer: {
      borderTopColor: colors.border,
      borderTopWidth: borders.width,
      paddingHorizontal: getDensityScale(density).space(spacing.xl),
      paddingVertical: getDensityScale(density).space(spacing.lg),
    },
  }),
);
