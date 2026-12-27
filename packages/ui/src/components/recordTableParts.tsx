import X from "lucide-react-native/icons/x";
import { useState } from "react";
import { Pressable, View } from "react-native";
import type { RowSelection } from "../hooks/useRowSelection";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { edgeGap, PinToBottom } from "../platform/ScreenEdge";
import { useInsets } from "../platform/useInsets";
import { useResponsive } from "../platform/useResponsive";
import { isWeb, webProps, webStyle } from "../platform/web";
import { getShadowStyle } from "../theme/shadowStyle";
import { useSlots, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { orderActions, type MenuAction } from "./actionModel";
import { Button } from "./Button";
import { CheckMark } from "./CheckMark";
import { IconButton } from "./IconButton";
import { Presence } from "./Presence";
import { resolveNoun, type RecordNoun } from "./recordNoun";
import { Text } from "./Text";

/** Something to do with every ticked row. */
export type RecordBulkAction = Omit<
  MenuAction,
  "onPress" | "description" | "shortcut"
> & {
  /** Gets the ids of the ticked rows. */
  onPress: (ids: string[]) => void;
  /**
   * `accent` fills the button in the accent color, for the one people mostly came for.
   * `danger` is red and goes last, like `destructive`.
   */
  tone?: "default" | "accent" | "danger";
  loading?: boolean;
};

const bulkVariants = {
  default: "outline",
  accent: "primary",
  danger: "danger",
} as const;

/** A checkbox without words, for a table row. It looks like `Checkbox`. */
export const SelectBox = ({
  checked,
  label,
  slot,
  inCard = false,
  onToggle,
  testID,
}: {
  checked: boolean | "mixed";
  label: string;
  slot: SlotResolver<"RecordTable">;
  /** Lines the box up with the edge of a card's padding. */
  inCard?: boolean;
  onToggle: () => void;
  testID: string;
}) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const { touch } = useResponsive();
  const checkboxSlot = useSlots("Checkbox", undefined);
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const filled = checked !== false;
  return (
    <Pressable
      {...interactionProps}
      {...webProps({
        onKeyDown: (event) => {
          if (event.key !== " ") return;
          event.preventDefault();
          onToggle();
        },
      })}
      role="checkbox"
      aria-label={label}
      aria-checked={checked}
      onPress={onToggle}
      testID={testID}
      style={[
        styles.selectPress,
        inCard && styles.selectPressCard,
        touch && styles.selectPressTouch,
        focusRing,
      ]}
    >
      <View
        style={slot(
          ["selectBox", filled && "selectBoxChecked"],
          checkboxSlot(
            ["box", filled && "boxChecked"],
            [
              styles.selectBox,
              hovered && { borderColor: colors.accent },
              filled && styles.selectBoxFilled,
            ],
          ),
        )}
      >
        <CheckMark
          checked={checked}
          color={colors.onAccent}
          style={checkboxSlot("icon")}
        />
      </View>
    </Pressable>
  );
};

/**
 * The bar for ticked rows. A browser keeps it in view with `sticky`. Phones have
 * no such thing, so there it floats over the bottom edge of the screen.
 */
export const BulkBar = ({
  visible,
  ...props
}: Parameters<typeof BulkActions>[0] & { visible: boolean }) => {
  const styles = useStyles();
  const { motion } = useTheme();
  const { bottom } = useInsets();
  // What the floating bar covers, so the last record can scroll clear of it.
  const [height, setHeight] = useState(64);
  const from = { opacity: 0, translateY: motion.distance.slide * 2 };
  const bar = (
    <Presence
      visible={visible}
      from={from}
      style={
        isWeb && [
          styles.bulkSticky,
          webStyle({ position: "sticky", bottom: bottom + edgeGap }),
        ]
      }
      onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
    >
      <BulkActions {...props} />
    </Presence>
  );
  if (isWeb) return bar;
  return (
    <>
      <PinToBottom>{bar}</PinToBottom>
      {visible && <View style={{ height: height + edgeGap }} />}
    </>
  );
};

/** How many rows are ticked, and what to do with them. */
const BulkActions = ({
  selection,
  actions,
  noun,
  slot,
}: {
  selection: RowSelection;
  noun?: RecordNoun;
  actions: readonly RecordBulkAction[];
  slot: SlotResolver<"RecordTable">;
}) => {
  const styles = useStyles();
  const { selectedIds, hiddenCount, clear } = selection;
  const hidden = hiddenCount > 0 ? `, ${hiddenCount} not shown` : "";
  return (
    <View
      role="toolbar"
      aria-label={`Actions for the selected ${resolveNoun(noun).plural}`}
      style={slot("bulkBar", styles.bulkBar)}
      testID="bulk-bar"
    >
      <View style={styles.bulkSummary}>
        <IconButton
          icon={X}
          size="sm"
          aria-label="Clear selection"
          onPress={clear}
          testID="bulk-clear"
        />
        <Text
          variant="label"
          tabular
          role="status"
          style={slot("bulkCount", styles.bulkCount)}
          testID="bulk-count"
        >
          {`${selectedIds.length} selected${hidden}`}
        </Text>
      </View>
      <View style={slot("bulkActions", styles.bulkActions)}>
        {orderActions(
          actions.map((action) => ({
            ...action,
            destructive: action.destructive || action.tone === "danger",
            onPress: () => action.onPress([...selectedIds]),
          })),
        ).map(({ id, label, icon, destructive, tone, ...action }) => (
          <Button
            key={id}
            size="sm"
            variant={bulkVariants[tone ?? (destructive ? "danger" : "default")]}
            leftIcon={icon}
            onPress={action.onPress}
            disabled={action.disabled}
            loading={action.loading}
            testID={action.testID ?? `bulk-${id}`}
          >
            {label}
          </Button>
        ))}
      </View>
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, shadows, spacing }) => ({
    selectPress: {
      alignItems: "center",
      alignSelf: "stretch",
      justifyContent: "center",
      minHeight: 28,
      width: 28,
    },
    selectPressCard: { marginLeft: -5, marginRight: 5 },
    // The box stays on the card's left padding, inside a full-size press area.
    selectPressTouch: {
      marginLeft: -spacing.md,
      marginRight: 0,
      minHeight: 44,
      width: 44,
    },
    bulkSticky: { zIndex: 2 },
    selectBox: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderColor: colors.controlBorder,
      borderRadius: radii.sm,
      borderWidth: Math.max(1.5, borders.width),
      height: 18,
      justifyContent: "center",
      width: 18,
    },
    selectBoxFilled: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    bulkBar: {
      alignItems: "center",
      backgroundColor: colors.surfaceRaised,
      borderColor: colors.borderStrong,
      borderRadius: radii.lg,
      borderWidth: borders.width,
      columnGap: spacing.lg,
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      paddingHorizontal: spacing.sm,
      paddingVertical: getDensityScale(density).space(spacing.sm),
      rowGap: spacing.sm,
      ...getShadowStyle(shadows.md),
    },
    bulkSummary: {
      alignItems: "center",
      flexDirection: "row",
      gap: spacing.xs,
    },
    bulkCount: { fontWeight: "600" },
    // Three wide buttons need a second line on a phone.
    bulkActions: {
      flexDirection: "row",
      flexShrink: 1,
      flexWrap: "wrap",
      gap: spacing.sm,
      maxWidth: "100%",
    },
  }),
);
