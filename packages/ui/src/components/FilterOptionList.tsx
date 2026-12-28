import { ActivityIndicator, View } from "react-native";
import type { ComboboxState } from "../hooks/useCombobox";
import { useResponsive } from "../platform/useResponsive";
import type { SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { Button } from "./Button";
import { CheckMark } from "./CheckMark";
import { CreateRow, SearchStatus } from "./comboboxParts";
import { ClearButton } from "./filterChipParts";
import { OptionList } from "./Select";
import { Text } from "./Text";

/** How the list looks, wherever it opens. */
export type FilterListOptions = {
  /**
   * A field to search the options. By default a list from your server has one, and
   * so does any list with more than 7 options.
   */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Shown when a search finds nothing. */
  emptyText?: string;
  /** The words on the "Create" row. Defaults to `Create "…"`. */
  createLabel?: (query: string) => string;
};

/** The search, the count and the options to tick, in a popover or a sheet. */
export const FilterOptionList = ({
  label,
  combobox,
  slot,
  searchable = true,
  searchPlaceholder = `Search ${label.toLowerCase()}`,
  emptyText,
  createLabel = (query) => `Create “${query}”`,
  canClear = true,
  onSelectAll,
}: FilterListOptions & {
  label: string;
  combobox: ComboboxState;
  slot: SlotResolver<"SearchableFilter">;
  /** Set false when clearing would change nothing. */
  canClear?: boolean;
  /** Shows "Select all". */
  onSelectAll?: () => void;
}) => {
  const { colors, density } = useTheme();
  const styles = useStyles();
  const { touch } = useResponsive();
  const { multiple, options, pinnedCount, query, values } = combobox;
  const { isSearching, error, createError, canCreate } = combobox;
  // A short list says it all by itself: a count above it would only push it down.
  const hasActions =
    onSelectAll !== undefined ||
    (searchable && (multiple || (canClear && values.length > 0)));
  const hasMatches = options.length > pinnedCount;
  // Loading over a list that is there only turns a spinner in the search field.
  const showStatus =
    createError !== null || (isSearching ? !hasMatches : error !== null);
  return (
    <OptionList
      name={label}
      select={combobox}
      slot={slot}
      searchable={searchable}
      searchPlaceholder={searchPlaceholder}
      pinnedCount={pinnedCount}
      emptyText={
        isSearching || error || canCreate
          ? null
          : (emptyText ??
            (query.trim() === ""
              ? pinnedCount > 0
                ? null
                : "Nothing to choose from"
              : undefined))
      }
      searchAccessory={
        <>
          {isSearching && hasMatches && (
            <ActivityIndicator
              size={14}
              color={colors.textSubtle}
              aria-label="Searching"
            />
          )}
          {query !== "" && (
            <View style={styles.searchClear}>
              <ClearButton
                label={`Clear ${label.toLowerCase()} search`}
                width={touch ? 44 : 28}
                onPress={() => combobox.setQuery("")}
              />
            </View>
          )}
        </>
      }
      before={
        <>
          {hasActions && (
            <View
              style={slot("actions", [
                styles.actions,
                touch && styles.actionsTouch,
              ])}
            >
              <Text
                variant="caption"
                tone="subtle"
                tabular
                aria-live="polite"
                style={slot("actionsText", styles.actionsText)}
              >
                {values.length === 0
                  ? "None selected"
                  : `${values.length} selected`}
              </Text>
              {onSelectAll && (
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={onSelectAll}
                  styles={quietAction}
                >
                  Select all
                </Button>
              )}
              {canClear && values.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Clear ${label.toLowerCase()}`}
                  onPress={combobox.clear}
                  styles={quietAction}
                  testID="filter-options-clear"
                >
                  Clear
                </Button>
              )}
            </View>
          )}
          {showStatus && (
            <SearchStatus
              combobox={combobox}
              frameStyle={(base) => slot("status", base)}
              textStyle={(base) => slot("statusText", base)}
            />
          )}
        </>
      }
      after={
        canCreate && (
          <CreateRow
            combobox={combobox}
            label={createLabel(query.trim())}
            frameStyle={(active, base) =>
              slot(["createOption", active && "optionActive"], base)
            }
            labelStyle={(base) => slot("createLabel", base)}
          />
        )
      }
      renderMark={(selected) => (
        <View
          style={slot(
            ["checkbox", selected && "checkboxSelected"],
            [
              styles.box,
              density === "dense" && !touch && styles.boxDense,
              !multiple && styles.boxRound,
              selected && styles.boxSelected,
            ],
          )}
        >
          <CheckMark
            checked={selected}
            size={12}
            color={colors.onAccent}
            style={slot("check")}
          />
        </View>
      )}
    />
  );
};

/** Lists with more options than this get a search. */
const shortList = 7;

export const needsSearch = ({
  searchable,
  isRemote,
  count,
}: {
  searchable: boolean | undefined;
  isRemote: boolean;
  count: number;
}): boolean => searchable ?? (isRemote || count > shortList);

/** Fits a button into a line of small text. */
const quietAction = { root: { paddingHorizontal: 8 } } as const;

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing }) => ({
    searchClear: {
      alignSelf: "stretch",
      flexDirection: "row",
      marginRight: -spacing.sm,
    },
    actions: {
      alignItems: "center",
      borderBottomColor: colors.border,
      borderBottomWidth: borders.width,
      flexDirection: "row",
      minHeight: getDensityScale(density).pointer.sm + spacing.xs,
      paddingLeft: spacing.md,
      paddingRight: spacing.xs,
    },
    actionsTouch: {
      minHeight: 48,
      paddingLeft: getDensityScale(density).space(spacing.xl),
      paddingRight: spacing.md,
    },
    actionsText: { flex: 1 },
    box: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderColor: colors.controlBorder,
      borderRadius: radii.sm,
      // A little heavier than a frame, because the box is small.
      borderWidth: Math.max(1.5, borders.width),
      height: 18,
      justifyContent: "center",
      width: 18,
    },
    boxDense: { height: 16, width: 16 },
    boxRound: { borderRadius: radii.full },
    boxSelected: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
  }),
);
