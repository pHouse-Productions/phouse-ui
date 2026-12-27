import { ScrollView, View } from "react-native";
import { useDisclosure } from "../hooks/useDisclosure";
import {
  useFilterBar,
  type FilterBarState,
  type UseFilterBarOptions,
} from "../hooks/useFilterBar";
import { keyboardScrollProps } from "../keyboard/keyboard";
import { useBreakpoint, useResponsive } from "../platform/useResponsive";
import { webProps } from "../platform/web";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { Button } from "./Button";
import { useChipRowInset } from "./ChipPressable";
import { Collapsible } from "./Collapsible";
import { describeDateRange, getRangePanelSize } from "./DateRangeFilter";
import { FacetRange } from "./FacetRange";
import {
  FilterBarContext,
  useFacetSelection,
  useFilterBarContext,
} from "./filterBarContext";
import { FilterChip } from "./filterChipParts";
import type {
  AsyncOptionFacet,
  DateRangeFacet,
  FilterFacet,
  OptionFacet,
} from "./filterModel";
import { FilterPills } from "./FilterPills";
import { FilterSearch } from "./FilterSearch";
import { fitToolbar, getFacetIcon } from "./filterToolbar";
import { FilterTray } from "./FilterTray";
import { useListControls } from "./listControls";
import { Presence } from "./Presence";
import { RemovableChip } from "./RemovableChip";
import { useOwnWidth } from "./ResponsiveGrid";
import { SearchableFilter } from "./SearchableFilter";
import { TableTools } from "./tableTools";
import { Heading } from "./Text";

export type FilterBarProps<Row> = SlotProps<"FilterBar"> & {
  searchable?: boolean;
  searchPlaceholder?: string;
  /**
   * Wait after the last key before `setSearch` runs, for a search kept in the
   * URL. Defaults to 0. `useServerRecordTable` already waits by itself.
   */
  searchDebounceMs?: number;
  /**
   * `popover` (default) gives each filter a chip that opens a list, and phones
   * one button for all of them. `pills` lays the options of every plain facet out
   * in a row. Date ranges and async facets stay chips.
   */
  presentation?: "popover" | "pills";
  /**
   * What shows while filters are on. With `clear` (default) each filter's own chip
   * shows its value and an ×, followed by "Clear all". `chips` adds a line with one
   * removable chip per value. Phones always have that line, because their filters
   * are behind one button.
   */
  activeFilters?: "chips" | "clear";
  /** Matching records, shown on the phone tray's button. */
  resultCount?: number;
} & (
    | (UseFilterBarOptions<Row> & { filters?: undefined })
    | {
        /** State from `useFilterBar`, to share it with a `RecordTable`. */
        filters: FilterBarState<Row>;
      }
  );

const noFacets = { facets: [] };

/**
 * Search and filters above a list. Each filter is a compact chip that opens its
 * own list. Phones get one button and a bottom sheet.
 */
export const FilterBar = <Row,>(props: FilterBarProps<Row>) => {
  const {
    searchable = true,
    searchPlaceholder = "Search",
    searchDebounceMs = 0,
    presentation = "popover",
    activeFilters = "clear",
    resultCount,
    styles: slotStyles,
    style,
  } = props;
  const own = useFilterBar<Row>(props.filters ? noFacets : props);
  const filters = props.filters ?? own;
  const styles = useStyles();
  const slot = useSlots("FilterBar", slotStyles);
  const { spacing } = useTheme();
  const chipRowInset = useChipRowInset();
  const { isCompact } = useBreakpoint();
  const { width, onLayout } = useOwnWidth();
  const controls = useListControls(filters.controls);
  const isPills = presentation === "pills";
  const hasTray = isCompact && !isPills;
  const hasChips = filters.chips.length > 0;
  const chipFacets = hasTray
    ? []
    : filters.facets.filter((facet) => !isPills || !isPlain(facet));
  const pillFacets = isPills ? filters.facets.filter(isPlain) : [];
  const { compactChips, narrowTools } = fitToolbar({
    width,
    hasSearch: searchable,
    labels: chipFacets.map(({ label }) => label),
    hasDisplay: controls.display !== null,
    hasRefresh: controls.refresh !== null,
  });
  const showsChipLine = activeFilters === "chips" || hasTray;
  const hasTrayContent =
    filters.facets.length > 0 ||
    controls.sort !== null ||
    controls.display !== null;
  const clearAll = (
    <Button
      variant="ghost"
      size={showsChipLine ? "sm" : "toolbar"}
      onPress={filters.clearAll}
      testID="filter-clear"
    >
      Clear all
    </Button>
  );

  return (
    <FilterBarContext.Provider
      value={{
        filters,
        slot,
        chipStyles: {
          root: slot("trigger"),
          rootActive: slot("triggerActive"),
          popover: slot("popover"),
          option: slot("option"),
          optionSelected: slot("optionSelected"),
          optionLabel: slot("optionLabel"),
        },
        resultCount,
      }}
    >
      <View
        role="group"
        aria-label="Search and filters"
        style={slot("root", styles.root, style)}
      >
        <View
          style={slot("toolbar", [
            styles.toolbar,
            !hasTray && styles.toolbarWrap,
          ])}
          onLayout={onLayout}
          testID="filter-toolbar"
        >
          {searchable && (
            <View
              style={slot(
                "search",
                isCompact ? styles.searchNarrow : styles.searchWide,
              )}
            >
              <FilterSearch
                placeholder={searchPlaceholder}
                value={filters.search}
                onChange={filters.setSearch}
                debounceMs={searchDebounceMs}
                clearCount={filters.clearCount}
              />
            </View>
          )}
          {hasTray && hasTrayContent && <FilterTray />}
          {chipFacets.map((facet) =>
            facet.type === "dateRange" ? (
              <DateRangeChip
                key={facet.key}
                facet={facet}
                compact={compactChips}
              />
            ) : (
              <FacetChip key={facet.key} facet={facet} compact={compactChips} />
            ),
          )}
          {!showsChipLine && (
            <Presence visible={hasChips} animateOnMount={false}>
              {clearAll}
            </Presence>
          )}
          {!hasTray && (controls.display || controls.refresh) && (
            <View style={styles.tools}>
              <TableTools
                display={controls.display}
                refresh={isCompact ? null : controls.refresh}
                narrow={narrowTools}
              />
            </View>
          )}
        </View>
        {pillFacets.map((facet) => (
          <FacetPills key={facet.key} facet={facet} />
        ))}
        {showsChipLine && (
          <Collapsible open={hasChips} gap={spacing.sm} unmountOnCollapse>
            {hasChips && (
              <View
                role="group"
                aria-label="Active filters"
                style={slot("chips", [styles.chips, chipRowInset])}
              >
                {filters.chips.map((chip) => (
                  <RemovableChip
                    key={chip.id}
                    label={chip.label}
                    actionLabel={`Remove filter ${chip.label}`}
                    compact
                    chipStyle={(base) => slot("chip", base)}
                    labelStyle={(base) => slot("chipLabel", base)}
                    onRemove={() => filters.removeFilter(chip)}
                  />
                ))}
                {clearAll}
              </View>
            )}
          </Collapsible>
        )}
      </View>
    </FilterBarContext.Provider>
  );
};

const isPlain = <Row,>(facet: FilterFacet<Row>): facet is OptionFacet<Row> =>
  facet.type !== "dateRange" && facet.type !== "async";

const FacetChip = <Row,>({
  facet,
  compact,
}: {
  facet: OptionFacet<Row> | AsyncOptionFacet<Row>;
  compact: boolean;
}) => {
  const { chipStyles } = useFilterBarContext();
  const { key, value: _readRow, type: _type, multiple: _many, ...rest } = facet;
  return (
    <SearchableFilter
      {...rest}
      {...(facet.type === "async" && { searchable: true })}
      {...useFacetSelection(facet)}
      icon={compact ? getFacetIcon(facet) : facet.icon}
      compact={compact}
      styles={chipStyles}
      testID={`filter-${key}`}
    />
  );
};

const DateRangeChip = <Row,>({
  facet,
  compact,
}: {
  facet: DateRangeFacet<Row>;
  compact: boolean;
}) => {
  const { key, label, presets, today } = facet;
  const bar = useFilterBarContext();
  const { filters, chipStyles } = bar;
  const { isWide } = useResponsive();
  const styles = useStyles();
  const slot = useSlots("SearchableFilter", chipStyles);
  const rangeSlot = useSlots("DateRangeFilter", undefined, "Select");
  const { isOpen, close, getTriggerProps } = useDisclosure({
    closeOnEscape: false, // The panel's own layer does this.
  });
  const text = describeDateRange(filters.getDateRange(key), presets, today);
  // On an iPad the popover draws elsewhere, out of the bar's reach.
  const panel = (
    <FilterBarContext.Provider value={bar}>
      <FacetRange facet={facet} beside={isWide} />
    </FilterBarContext.Provider>
  );
  return (
    <FilterChip
      label={label}
      icon={getFacetIcon(facet)}
      compact={compact}
      summary={text === null ? null : { text, more: 0 }}
      description={text ?? "any date"}
      isOpen={isOpen}
      onClose={close}
      triggerProps={{
        ...getTriggerProps(),
        ...webProps({ "aria-haspopup": "dialog", "aria-controls": undefined }),
      }}
      onClear={() => filters.setFacet(key, null)}
      slot={slot}
      testID={`filter-${key}`}
      popoverSlot={(base) => slot("popover", rangeSlot("popover", base))}
      panelSize={getRangePanelSize(presets?.length !== 0)}
    >
      {isWide ? (
        <ScrollView
          {...keyboardScrollProps}
          contentContainerStyle={styles.rangePopover}
        >
          {panel}
        </ScrollView>
      ) : (
        panel
      )}
    </FilterChip>
  );
};

const FacetPills = <Row,>({ facet }: { facet: OptionFacet<Row> }) => {
  const { filters, slot } = useFilterBarContext();
  const styles = useStyles();
  const { key, label, options, multiple } = facet;
  const values = filters.selection[key] ?? [];
  return (
    <View style={slot("facet", styles.pillRow)}>
      <Heading level={3} variant="label" style={slot("facetTitle")}>
        {label}
      </Heading>
      {multiple ? (
        <FilterPills
          aria-label={label}
          options={options}
          multiple
          value={values}
          onValueChange={(next) => filters.setFacet(key, next)}
        />
      ) : (
        <FilterPills
          aria-label={label}
          options={options}
          value={values[0] ?? null}
          onValueChange={(next) => filters.setFacet(key, next)}
        />
      )}
    </View>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  root: { alignSelf: "stretch", gap: spacing.sm },
  toolbar: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
  toolbarWrap: { flexWrap: "wrap" },
  searchNarrow: { flex: 1, minWidth: 0 },
  searchWide: { flexBasis: 200, flexGrow: 1, maxWidth: 360, minWidth: 200 },
  tools: { marginLeft: "auto" },
  rangePopover: { padding: spacing.sm },
  pillRow: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  chips: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
}));
