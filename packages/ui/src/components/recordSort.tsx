import ArrowDown from "lucide-react-native/icons/arrow-down";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import ArrowUpDown from "lucide-react-native/icons/arrow-up-down";
import { useRef } from "react";
import { Pressable, ScrollView, type ViewInstance } from "react-native";
import { useDisclosure } from "../hooks/useDisclosure";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useBreakpoint, useResponsive } from "../platform/useResponsive";
import { webProps } from "../platform/web";
import { useSlots, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";
import type { ListControls } from "./listControls";
import { PopoverPanel } from "./PopoverPanel";
import { SortList } from "./tableTools";
import { Text } from "./Text";

/**
 * Says how cards are sorted, in a few quiet words beside the count. A press opens
 * the filter sheet, which has the choices, or a list of its own without one.
 */
export const SortButton = ({
  sort,
  slot,
  openTray,
}: {
  sort: NonNullable<ListControls["sort"]>;
  slot: SlotResolver<"RecordTable">;
  /** Opens the filter sheet. False when there is none. */
  openTray: () => boolean;
}) => {
  const { colors, density } = useTheme();
  const styles = useStyles();
  const selectSlot = useSlots("Select", undefined);
  const { isCompact } = useBreakpoint();
  const { touch } = useResponsive();
  const anchor = useRef<ViewInstance>(null);
  const { isOpen, open, close } = useDisclosure({
    closeOnEscape: false, // The panel's own layer does this.
  });
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const { options, value } = sort;
  const label = options.find(({ key }) => key === value?.key)?.label;
  const sorted = value !== null && label !== undefined;
  const ink = hovered ? colors.text : colors.textMuted;
  const Icon = !sorted
    ? ArrowUpDown
    : value.direction === "asc"
      ? ArrowUp
      : ArrowDown;
  return (
    <>
      <Pressable
        {...interactionProps}
        {...webProps({ "aria-haspopup": "dialog" })}
        ref={anchor}
        role="button"
        aria-label={
          sorted
            ? `Sorted by ${label}, ${value.direction === "asc" ? "ascending" : "descending"}. Change the sort`
            : "Sort"
        }
        aria-expanded={isOpen}
        onPress={() => {
          if (!(isCompact && openTray())) open();
        }}
        testID="record-sort"
        style={[
          styles.button,
          touch && { minHeight: getDensityScale(density).row.touch },
          focusRing,
        ]}
      >
        <Text
          variant="caption"
          numberOfLines={1}
          style={slot("sortText", [styles.text, { color: ink }])}
        >
          {sorted ? `Sorted by ${label}` : "Sort"}
        </Text>
        <Icon size={13} color={ink} strokeWidth={2.25} />
      </Pressable>
      {isCompact ? (
        <BottomSheet
          visible={isOpen}
          onClose={close}
          title="Sort by"
          scrollable={false}
          footer={<Button onPress={close}>Done</Button>}
        >
          <ScrollView style={styles.scroll}>
            <SortList sort={sort} />
          </ScrollView>
        </BottomSheet>
      ) : (
        <PopoverPanel
          visible={isOpen}
          onClose={close}
          name="Sort by"
          anchor={anchor}
          size={{ minWidth: 240, maxHeight: 420 }}
          slot={(base) => selectSlot("popover", base)}
          testID="sort-panel"
        >
          <ScrollView style={styles.scroll}>
            <SortList sort={sort} />
          </ScrollView>
        </PopoverPanel>
      )}
    </>
  );
};

const useStyles = createThemedStyles(({ radii, spacing }) => ({
  button: {
    alignItems: "center",
    borderRadius: radii.sm,
    flexDirection: "row",
    flexShrink: 1,
    gap: spacing.xs,
    minHeight: 28,
    minWidth: 0,
  },
  text: { flexShrink: 1, fontWeight: "500", letterSpacing: 0 },
  scroll: { flexGrow: 0, flexShrink: 1 },
}));
