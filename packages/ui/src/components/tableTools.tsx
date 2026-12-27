import Columns3 from "lucide-react-native/icons/columns-3";
import LayoutGrid from "lucide-react-native/icons/layout-grid";
import RefreshCw from "lucide-react-native/icons/refresh-cw";
import Table2 from "lucide-react-native/icons/table-2";
import { View } from "react-native";
import type { TableView } from "../hooks/useTableDisplay";
import { useResponsive } from "../platform/useResponsive";
import { createThemedStyles } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { Button } from "./Button";
import { ChoiceRow } from "./ChoiceRow";
import { IconButton } from "./IconButton";
import type { ListControls } from "./listControls";
import type { SortState } from "./recordQuery";
import { SegmentedControl } from "./SegmentedControl";
import { ToolPanel } from "./ToolPanel";

type Display = NonNullable<ListControls["display"]>;
type Sort = NonNullable<ListControls["sort"]>;

const viewOptions = [
  { value: "table", label: "Table", icon: Table2 },
  { value: "cards", label: "Cards", icon: LayoutGrid },
] as const;

export const ViewSwitch = ({
  display,
  iconOnly = false,
}: {
  display: Display;
  iconOnly?: boolean;
}) => (
  <SegmentedControl<TableView>
    aria-label="View"
    size={iconOnly ? "toolbar" : "sm"}
    iconOnly={iconOnly}
    options={viewOptions}
    value={display.shownView}
    onValueChange={display.setView}
  />
);

/** A box for every column, and a way back to how the table started. */
export const ColumnList = ({ display }: { display: Display }) => {
  const styles = useStyles();
  const { touch } = useResponsive();
  return (
    <View
      role="group"
      aria-label="Columns"
      style={touch ? styles.listTouch : styles.list}
    >
      {display.columnOptions.map(({ key, label, visible, locked }) => (
        <ChoiceRow
          key={key}
          role="checkbox"
          label={label}
          checked={visible}
          disabled={locked}
          onPress={() => display.toggleColumn(key)}
          testID={`column-${key}`}
        />
      ))}
      <View style={styles.reset}>
        <Button
          size="sm"
          variant="ghost"
          fullWidth
          disabled={!display.isCustomized}
          onPress={display.reset}
          testID="display-reset"
        >
          Reset to defaults
        </Button>
      </View>
    </View>
  );
};

/** Filter chips beside it use the same weight. */
const likeChips = { label: { fontWeight: "500" } } as const;

const directions = [
  { value: "asc", label: "Ascending" },
  { value: "desc", label: "Descending" },
] as const;

export const DirectionSwitch = ({
  sort,
  short = false,
}: {
  sort: Sort;
  /** Says "Asc" and "Desc", for the end of a line. */
  short?: boolean;
}) => {
  const { value, onChange } = sort;
  if (!value) return null;
  return (
    <SegmentedControl<SortState["direction"]>
      aria-label="Sort direction"
      size="sm"
      fullWidth={!short}
      options={
        short
          ? [
              { value: "asc", label: "Asc" },
              { value: "desc", label: "Desc" },
            ]
          : directions
      }
      value={value.direction}
      onValueChange={(direction) => onChange({ ...value, direction })}
    />
  );
};

/** The columns to sort by, and which way. */
export const SortList = ({
  sort,
  onChosen,
}: {
  sort: Sort;
  /** Runs after a choice, such as to go back. */
  onChosen?: () => void;
}) => {
  const styles = useStyles();
  const { touch } = useResponsive();
  const { options, value, onChange } = sort;
  return (
    <View style={touch ? styles.listTouch : styles.list}>
      {value && (
        <View style={styles.direction}>
          <DirectionSwitch sort={sort} />
        </View>
      )}
      <View role="radiogroup" aria-label="Sort by">
        {sort.canReset && (
          <ChoiceRow
            role="radio"
            label="Default order"
            checked={value === null}
            onPress={() => {
              onChange(null);
              onChosen?.();
            }}
            testID="sort-default"
          />
        )}
        {options.map(({ key, label }) => (
          <ChoiceRow
            key={key}
            role="radio"
            label={label}
            checked={key === value?.key}
            onPress={() => {
              onChange({ key, direction: value?.direction ?? "asc" });
              onChosen?.();
            }}
            testID={`sort-${key}`}
          />
        ))}
      </View>
    </View>
  );
};

/** Columns, view and refresh, at the end of a toolbar. */
export const TableTools = ({
  display,
  refresh,
  narrow = false,
}: Pick<ListControls, "display" | "refresh"> & {
  /** Shows only icons. */
  narrow?: boolean;
}) => {
  const styles = useStyles();
  if (!display && !refresh) return null;
  return (
    <View role="group" aria-label="Table options" style={styles.tools}>
      {display && (
        <ToolPanel
          title="Columns"
          testID="columns-panel"
          trigger={(props) =>
            narrow ? (
              <IconButton
                {...props}
                icon={Columns3}
                aria-label="Columns"
                variant="outline"
                size="toolbar"
                testID="table-columns"
              />
            ) : (
              <Button
                {...props}
                leftIcon={Columns3}
                variant="outline"
                size="toolbar"
                styles={likeChips}
                testID="table-columns"
              >
                Columns
              </Button>
            )
          }
        >
          <ColumnList display={display} />
        </ToolPanel>
      )}
      {display && <ViewSwitch display={display} iconOnly />}
      {refresh && <RefreshButton refresh={refresh} />}
    </View>
  );
};

export const RefreshButton = ({
  refresh,
  quiet = false,
}: {
  refresh: NonNullable<ListControls["refresh"]>;
  /** Without a frame, beside text. */
  quiet?: boolean;
}) => (
  <IconButton
    icon={RefreshCw}
    aria-label="Refresh"
    variant={quiet ? "ghost" : "outline"}
    size="toolbar"
    loading={refresh.refreshing}
    onPress={() => refresh.onRefresh()}
    testID="table-refresh"
  />
);

const useStyles = createThemedStyles(({ density, spacing }) => {
  // Boxes line up with the sheet's title, like the options of a filter.
  const side = getDensityScale(density).space(spacing.xl);
  return {
    tools: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
    list: { padding: spacing.xs },
    listTouch: {
      paddingBottom: spacing.md,
      paddingHorizontal: Math.max(0, side - spacing.sm),
    },
    reset: { paddingTop: spacing.xs },
    direction: { flexDirection: "row", padding: spacing.sm },
  };
});
