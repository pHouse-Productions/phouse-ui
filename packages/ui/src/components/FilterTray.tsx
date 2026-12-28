import ArrowLeft from "lucide-react-native/icons/arrow-left";
import ArrowUpDown from "lucide-react-native/icons/arrow-up-down";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Columns3 from "lucide-react-native/icons/columns-3";
import LayoutGrid from "lucide-react-native/icons/layout-grid";
import ListFilter from "lucide-react-native/icons/list-filter";
import X from "lucide-react-native/icons/x";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Pressable,
  ScrollView,
  View,
  type ViewInstance,
  type ViewStyle,
} from "react-native";
import { useDisclosure } from "../hooks/useDisclosure";
import { keyboardScrollProps } from "../keyboard/keyboard";
import { useDismissLayer } from "../platform/useDismissLayer";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useCssTransition } from "../platform/useMotion";
import { useResponsive } from "../platform/useResponsive";
import { isWeb } from "../platform/web";
import { useSlots } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { getControlHeight, textSize } from "../tokens/scales";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";
import { describeDateRange } from "./DateRangeFilter";
import { FacetRange } from "./FacetRange";
import {
  FilterBarContext,
  useFacetSelection,
  useFilterBarContext,
} from "./filterBarContext";
import { describeChoices, summarizeChoices } from "./filterChipParts";
import {
  isAtDefault,
  type AsyncOptionFacet,
  type FilterFacet,
  type OptionFacet,
  type ToggleFacet,
} from "./filterModel";
import { FilterOptionList, needsSearch } from "./FilterOptionList";
import { getFacetIcon, isPinned } from "./filterToolbar";
import { HeightTransition } from "./HeightTransition";
import type { IconComponent } from "./icon";
import { IconButton } from "./IconButton";
import { useListControls } from "./listControls";
import { nameRecords } from "./recordNoun";
import { Presence } from "./Presence";
import { useFilterOptions } from "./SearchableFilter";
import { SlotIcon } from "./SlotIcon";
import { Switch } from "./Switch";
import {
  ColumnList,
  DirectionSwitch,
  SortList,
  ViewSwitch,
} from "./tableTools";
import { Heading, Text } from "./Text";

/** Screens that belong to the table instead of a filter. */
const sortStep = "$sort";
const columnsStep = "$columns";

/**
 * One button for every filter, on phones. Its sheet has the table's sort first,
 * then the filters, then the columns. A press on one slides to its choices and
 * back.
 */
export const FilterTray = () => {
  const bar = useFilterBarContext();
  const { filters, resultCount, trayLabel } = bar;
  const { sort, display, noun } = useListControls(filters.controls);
  const styles = useStyles();
  const { colors, motion } = useTheme();
  const sheetSlot = useSlots("BottomSheet", undefined);
  const { isOpen, open, close, id } = useDisclosure({
    closeOnEscape: false, // The sheet does this with its focus trap.
  });
  const [step, setStep] = useState<string | null>(null);
  // The first screen comes with the sheet. Later ones slide in.
  const [hasMoved, setMoved] = useState(false);
  const facets = filters.facets.filter((item) => !isPinned(item));
  const facet = facets.filter(hasChoices).find(({ key }) => key === step);
  const isFirst =
    !facet &&
    !(step === sortStep && sort) &&
    !(step === columnsStep && display);
  const home = sort ? "Filters & sort" : "Filters";
  const title =
    facet?.label ??
    (isFirst ? home : step === sortStep ? "Sort by" : "Columns");
  const go = (next: string | null) => {
    setMoved(true);
    setStep(next);
  };
  const back = () => go(null);
  // Escape and the Android back button leave a filter before the sheet.
  useDismissLayer({
    active: isOpen && !isFirst,
    onDismiss: back,
  });

  const start = () => {
    setStep(null);
    setMoved(false);
    open();
  };
  // The table's "Sorted by" line opens this sheet too.
  const openFromTable = useEffectEvent(start);
  const { controls } = filters;
  useEffect(() => {
    controls.setTray(() => openFromTable());
    return () => controls.setTray(null);
  }, [controls]);

  const backButton = useRef<ViewInstance>(null);
  const rows = useRef(new Map<string, ViewInstance>());
  const lastStep = useRef(step);
  const moveFocus = useEffectEvent(() => {
    const left = lastStep.current;
    lastStep.current = step;
    if (!isWeb || !isOpen || left === step) return;
    if (step !== null) backButton.current?.focus();
    else if (left !== null) rows.current.get(left)?.focus();
  });
  useEffect(() => moveFocus(), [step]);

  const rowRef = (key: string) => (node: ViewInstance | null) => {
    if (node) rows.current.set(key, node);
    else rows.current.delete(key);
  };
  const sortedBy = sort?.options.find(({ key }) => key === sort.value?.key);
  const firstScreen = (
    <ScrollView style={styles.scroll} {...keyboardScrollProps}>
      <View style={styles.rows}>
        {sort && (
          <View style={styles.split}>
            <TrayRow
              ref={rowRef(sortStep)}
              icon={ArrowUpDown}
              label="Sort by"
              value={sortedBy?.label ?? "Any order"}
              description={sortedBy?.label ?? "any order"}
              active={false}
              onPress={() => go(sortStep)}
              testID="filter-row-sort"
              style={styles.splitRow}
            />
            <DirectionSwitch sort={sort} short />
          </View>
        )}
        {facets.map((item) =>
          hasChoices(item) ? (
            <FacetRow
              key={item.key}
              facet={item}
              ref={rowRef(item.key)}
              onPress={() => go(item.key)}
            />
          ) : (
            <ToggleRow key={item.key} facet={item} />
          ),
        )}
        {display && (
          <>
            <TrayRow
              ref={rowRef(columnsStep)}
              icon={Columns3}
              label="Columns"
              value={describeColumns(display.columnOptions)}
              description={describeColumns(display.columnOptions)}
              active={false}
              onPress={() => go(columnsStep)}
              testID="filter-row-columns"
            />
            <View style={[styles.split, styles.viewRow]}>
              <LayoutGrid size={18} color={colors.textMuted} strokeWidth={2} />
              <Text style={[styles.rowLabel, styles.viewLabel]}>View</Text>
              <ViewSwitch display={display} />
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
  const screen: ReactNode = facet ? (
    facet.type === "dateRange" ? (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.range}
        {...keyboardScrollProps}
      >
        <FacetRange facet={facet} beside={false} />
      </ScrollView>
    ) : (
      <FacetOptions facet={facet} onDone={back} />
    )
  ) : isFirst ? (
    firstScreen
  ) : (
    <ScrollView style={styles.scroll}>
      {step === sortStep && sort && <SortList sort={sort} onChosen={back} />}
      {step === columnsStep && display && <ColumnList display={display} />}
    </ScrollView>
  );
  // A long list has "Clear" beside its count.
  const canClear =
    facet !== undefined &&
    (facet.type === "dateRange" ||
      (facet.type !== "async" && !hasOwnClear(facet))) &&
    (filters.selection[facet.key] ?? []).length > 0 &&
    !isAtDefault(facet, filters.selection);
  return (
    <>
      <TrayButton
        label={trayLabel ?? (sort ? "Filters and sort" : "Filters")}
        activeCount={
          filters.chips.filter(({ facetKey }) =>
            facets.some(({ key }) => key === facetKey),
          ).length
        }
        isOpen={isOpen}
        onPress={start}
      />
      <BottomSheet
        id={id}
        visible={isOpen}
        onClose={close}
        title={facet ? `${facet.label} filter` : title}
        hideHeader
        scrollable={false}
        footer={
          <View style={styles.footer}>
            <View style={styles.footerButton}>
              <Button
                variant="outline"
                onPress={filters.clearAll}
                disabled={!filters.isActive}
                testID="filter-tray-clear"
              >
                Clear all
              </Button>
            </View>
            <View style={styles.footerButton}>
              <Button onPress={close} testID="filter-tray-done">
                {resultCount === undefined
                  ? "Done"
                  : `Show ${resultCount} ${nameRecords(resultCount, noun)}`}
              </Button>
            </View>
          </View>
        }
      >
        <View style={sheetSlot("header", styles.header)}>
          {!isFirst && (
            <IconButton
              ref={backButton}
              icon={ArrowLeft}
              aria-label="Back"
              onPress={back}
              testID="filter-tray-back"
            />
          )}
          <Heading
            level={2}
            variant="section"
            numberOfLines={1}
            style={sheetSlot("title", [
              styles.title,
              isFirst && styles.titleAlone,
            ])}
          >
            {title}
          </Heading>
          {canClear && (
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Clear ${title.toLowerCase()}`}
              onPress={() => filters.setFacet(facet.key, null)}
              testID="filter-step-clear"
            >
              Clear
            </Button>
          )}
          <IconButton icon={X} aria-label="Close" onPress={close} />
        </View>
        <HeightTransition step={step ?? ""} shrink>
          <Presence
            key={step ?? ""}
            visible
            animateOnMount={hasMoved}
            from={{
              opacity: 0,
              translateX: motion.distance.slide * (isFirst ? -4 : 4),
            }}
            style={styles.screen}
          >
            {/* On phones a sheet draws elsewhere, out of the bar's reach. */}
            <FilterBarContext.Provider value={bar}>
              {screen}
            </FilterBarContext.Provider>
          </Presence>
        </HeightTransition>
      </BottomSheet>
    </>
  );
};

/** Opens a list or a calendar. A toggle has nothing to open. */
const hasChoices = <Row,>(
  facet: FilterFacet<Row>,
): facet is Exclude<FilterFacet<Row>, ToggleFacet<Row>> =>
  facet.kind !== "toggle";

const describeColumns = (columns: readonly { visible: boolean }[]) => {
  const shown = columns.filter(({ visible }) => visible).length;
  return shown === columns.length ? "All" : `${shown} of ${columns.length}`;
};

const hasOwnClear = <Row,>(facet: OptionFacet<Row>) =>
  facet.selectAll === true ||
  needsSearch({
    searchable: facet.searchable,
    isRemote: false,
    count: facet.options.length,
  });

const TrayButton = ({
  label,
  activeCount,
  isOpen,
  onPress,
}: {
  label: string;
  activeCount: number;
  isOpen: boolean;
  onPress: () => void;
}) => {
  const { slot, trayLabel } = useFilterBarContext();
  const { colors, density } = useTheme();
  const styles = useStyles();
  const { touch } = useResponsive();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible);
  const transition = useCssTransition("background-color, border-color");
  const active = activeCount > 0;
  const height = getControlHeight("toolbar", touch, density);
  return (
    <Pressable
      {...interactionProps}
      role="button"
      aria-label={active ? `${label}, ${activeCount} active` : label}
      aria-expanded={isOpen}
      onPress={onPress}
      testID="filter-tray-open"
      style={slot(
        ["trigger", active && "triggerActive"],
        [
          styles.button,
          trayLabel !== undefined && styles.buttonWithLabel,
          transition,
          { height, minWidth: height },
          hovered && styles.buttonHovered,
          active && styles.buttonActive,
          focusRing,
        ],
      )}
    >
      <ListFilter
        size={18}
        color={active ? colors.accentText : colors.text}
        strokeWidth={2}
      />
      {trayLabel && (
        <Text
          variant="label"
          numberOfLines={1}
          style={slot("triggerLabel", [
            styles.buttonLabel,
            { color: active ? colors.accentText : colors.text },
          ])}
        >
          {trayLabel}
        </Text>
      )}
      {active && (
        <View style={slot("badge", styles.badge)}>
          <Text
            variant="caption"
            tabular
            style={slot("badgeText", [
              styles.badgeText,
              { color: colors.onAccent },
            ])}
          >
            {activeCount}
          </Text>
        </View>
      )}
    </Pressable>
  );
};

const FacetRow = <Row,>({
  facet,
  ref,
  onPress,
}: {
  facet: Exclude<FilterFacet<Row>, ToggleFacet<Row>>;
  ref: (node: ViewInstance | null) => void;
  onPress: () => void;
}) => {
  const { filters } = useFilterBarContext();
  const { key, label } = facet;
  const chosen = filters.getSelectedOptions(key);
  const range =
    facet.type === "dateRange"
      ? describeDateRange(filters.getDateRange(key), facet.presets, facet.today)
      : null;
  const summary =
    facet.type === "dateRange"
      ? range === null
        ? null
        : { text: range, more: 0 }
      : summarizeChoices(chosen);
  return (
    <TrayRow
      ref={ref}
      icon={getFacetIcon(facet)}
      label={label}
      value={summary?.text ?? "Any"}
      more={summary?.more}
      description={range ?? describeChoices(chosen)}
      active={summary !== null && !isAtDefault(facet, filters.selection)}
      onPress={onPress}
      testID={`filter-row-${key}`}
    />
  );
};

/** A filter that is on or off, changed in place. */
const ToggleRow = <Row,>({ facet }: { facet: ToggleFacet<Row> }) => {
  const { filters, slot } = useFilterBarContext();
  const { colors, density } = useTheme();
  const styles = useStyles();
  const { key, label } = facet;
  const isOn = filters.isToggled(key);
  return (
    <View
      style={slot("facet", [
        styles.row,
        { minHeight: getDensityScale(density).row.touch + 8 },
      ])}
    >
      <SlotIcon
        icon={getFacetIcon(facet)}
        size={18}
        color={isOn ? colors.accentText : colors.textMuted}
        style={{}}
      />
      <View style={styles.toggle}>
        <Switch
          label={label}
          value={isOn}
          onValueChange={(next) => filters.setToggle(key, next)}
          styles={{ label: slot("facetTitle", styles.rowLabel) }}
          testID={`filter-row-${key}`}
        />
      </View>
    </View>
  );
};

/** One line of the first screen: what it is, what is chosen, and an arrow. */
const TrayRow = ({
  icon,
  label,
  value,
  more = 0,
  description,
  active,
  ref,
  onPress,
  testID,
  style,
}: {
  icon: IconComponent;
  label: string;
  value: string;
  /** How many more are chosen. */
  more?: number;
  /** What is chosen, for screen readers. */
  description: string;
  active: boolean;
  ref: (node: ViewInstance | null) => void;
  onPress: () => void;
  testID: string;
  style?: ViewStyle;
}) => {
  const { slot } = useFilterBarContext();
  const { colors, density } = useTheme();
  const styles = useStyles();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const valueStyle = slot("facetValue", [
    active && styles.valueActive,
    { color: active ? colors.accentText : colors.textMuted },
  ]);
  return (
    <Pressable
      {...interactionProps}
      ref={ref}
      role="button"
      aria-label={`${label}: ${description}`}
      onPress={onPress}
      testID={testID}
      style={slot("facet", [
        styles.row,
        { minHeight: getDensityScale(density).row.touch + 8 },
        hovered && styles.rowHovered,
        focusRing,
        style,
      ])}
    >
      <SlotIcon
        icon={icon}
        size={18}
        color={active ? colors.accentText : colors.textMuted}
        style={{}}
      />
      <Text style={slot("facetTitle", styles.rowLabel)}>{label}</Text>
      <View style={styles.rowValue}>
        <Text
          variant="label"
          numberOfLines={1}
          style={[valueStyle, styles.fit]}
        >
          {value}
        </Text>
        {more > 0 && (
          <Text variant="label" tabular style={valueStyle}>
            {`+${more}`}
          </Text>
        )}
      </View>
      <ChevronRight size={18} color={colors.textSubtle} strokeWidth={2} />
    </Pressable>
  );
};

/** One facet's list in the tray. It opens as it slides in. */
const FacetOptions = <Row,>({
  facet,
  onDone,
}: {
  facet: OptionFacet<Row> | AsyncOptionFacet<Row>;
  onDone: () => void;
}) => {
  const { chipStyles } = useFilterBarContext();
  const {
    value: _readRow,
    kind: _kind,
    type: _type,
    multiple: _many,
    pinned: _pinned,
    defaultValue: _normal,
    ...rest
  } = facet;
  const { listProps } = useFilterOptions({
    ...rest,
    ...(facet.type === "async" && { searchable: true }),
    ...useFacetSelection(facet),
    isOpen: true,
    // One choice is the whole task, so it leads back to the other filters.
    onOpenChange: (isOpen) => {
      if (!isOpen) onDone();
    },
  });
  const isAsync = facet.type === "async";
  const report = useEffectEvent((isOpen: boolean) => {
    if (facet.type !== "async") return;
    if (!isOpen) facet.onSearchChange?.("");
    facet.onOpenChange?.(isOpen);
  });
  useEffect(() => {
    if (!isAsync) return;
    report(true);
    return () => report(false);
  }, [isAsync]);
  return (
    <FilterOptionList
      {...listProps}
      slot={useSlots("SearchableFilter", chipStyles, "Select")}
    />
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing, typography }) => {
    const side = getDensityScale(density).space(spacing.xl);
    return {
      button: {
        alignItems: "center",
        backgroundColor: colors.surface,
        borderColor: colors.borderStrong,
        borderRadius: radii.md,
        borderWidth: borders.width,
        flexDirection: "row",
        gap: 6,
        justifyContent: "center",
        paddingHorizontal: spacing.sm,
      },
      buttonWithLabel: { maxWidth: "50%", paddingHorizontal: spacing.md },
      buttonLabel: { flexShrink: 1, fontWeight: "500" },
      buttonHovered: { borderColor: colors.controlBorder },
      buttonActive: {
        backgroundColor: colors.accentSoft,
        borderColor: colors.accentText,
      },
      badge: {
        alignItems: "center",
        backgroundColor: colors.accent,
        borderRadius: radii.full,
        height: 20,
        justifyContent: "center",
        minWidth: 20,
        paddingHorizontal: 5,
      },
      badgeText: { fontWeight: "700" },
      header: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.xs,
        minHeight: 48,
        paddingBottom: spacing.xs,
        // The back arrow, 18px in a 44px button, starts where the boxes do.
        paddingLeft: Math.max(0, side - 13),
        paddingRight: spacing.sm,
      },
      title: { flex: 1 },
      titleAlone: { paddingLeft: Math.min(side, 13) },
      screen: { flexShrink: 1, minHeight: 0 },
      scroll: { flexGrow: 0, flexShrink: 1 },
      rows: { paddingBottom: spacing.sm },
      range: { paddingBottom: spacing.lg, paddingHorizontal: side },
      row: {
        alignItems: "center",
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        flexDirection: "row",
        gap: spacing.md,
        paddingHorizontal: side,
      },
      toggle: { flex: 1, minWidth: 0 },
      split: {
        alignItems: "center",
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        flexDirection: "row",
        paddingRight: side,
      },
      splitRow: { borderTopWidth: 0, flex: 1, paddingRight: spacing.sm },
      viewRow: { gap: spacing.md, minHeight: 60, paddingLeft: side },
      viewLabel: { flex: 1 },
      rowHovered: { backgroundColor: colors.surfaceHover },
      rowLabel: { ...textSize(typography.body), fontWeight: "500" },
      rowValue: {
        flex: 1,
        flexDirection: "row",
        gap: spacing.xs,
        justifyContent: "flex-end",
        minWidth: 0,
      },
      valueActive: { fontWeight: "600" },
      fit: { flexShrink: 1 },
      footer: { flexDirection: "row", gap: spacing.sm },
      footerButton: { flex: 1 },
    };
  },
);
