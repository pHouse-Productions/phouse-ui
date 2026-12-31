import {
  useCombobox,
  type ComboboxBehavior,
  type ComboboxState,
} from "../hooks/useCombobox";
import { webProps } from "../platform/web";
import { useSlots, type SlotProps } from "../theme/slots";
import {
  describeChoices,
  FilterChip,
  summarizeChoices,
} from "./filterChipParts";
import {
  FilterOptionList,
  needsSearch,
  type FilterListOptions,
  type FilterPaging,
} from "./FilterOptionList";
import type { IconComponent } from "./icon";
import type { SelectOption } from "./Select";
import { filterOptions } from "./selectOptions";

/** Several values, or one with `multiple={false}`. Names come along. */
export type SearchableFilterSelection =
  | {
      multiple?: true;
      value: readonly string[];
      onValueChange: (value: string[], options: SelectOption[]) => void;
    }
  | {
      multiple: false;
      value: string | null;
      onValueChange: (
        value: string | null,
        option: SelectOption | null,
      ) => void;
    };

/** The list behind a filter, however it is shown. */
export type FilterOptionsProps = SearchableFilterSelection &
  FilterListOptions &
  Pick<
    ComboboxBehavior<SelectOption>,
    | "options"
    | "selectedOptions"
    | "onSearchChange"
    | "searchFn"
    | "searchDebounceMs"
    | "loading"
    | "error"
    | "onRetry"
    | "onCreate"
    | "isOpen"
    | "defaultOpen"
    | "onOpenChange"
  > & {
    label: string;
    /** Adds "Select all", for a short list that needs no server. */
    selectAll?: boolean;
    /**
     * The choice is the filter's normal one. It shows without the look of an active
     * filter, and there is nothing to clear.
     */
    atDefault?: boolean;
  };

export type SearchableFilterProps = SlotProps<"SearchableFilter"> &
  FilterOptionsProps &
  FilterPaging & {
    /** Shown before the label. */
    icon?: IconComponent;
    /** Adds an × to the chip while something is chosen. Defaults to true. */
    clearable?: boolean;
    /** Shows only the icon and how many are chosen. Needs an `icon`. */
    compact?: boolean;
    disabled?: boolean;
    testID?: string;
  };

/** Runs the list and gives what `FilterOptionList` needs to draw it. */
export const useFilterOptions = (props: FilterOptionsProps) => {
  const { options, selectedOptions, selectAll = false } = props;
  const { searchable, searchPlaceholder, emptyText, createLabel } = props;
  const nameValues = (values: readonly string[]): SelectOption[] => {
    const named = [...combobox.options, ...combobox.selectedOptions];
    return values.map(
      (value) =>
        named.find((option) => option.value === value) ?? {
          value,
          label: value,
        },
    );
  };
  const change = (values: readonly string[]) => {
    if (props.multiple !== false)
      props.onValueChange([...values], nameValues(values));
    else {
      const [option = null] = nameValues(values);
      props.onValueChange(option?.value ?? null, option);
    }
  };
  const combobox: ComboboxState = useCombobox<SelectOption>({
    options,
    selectedOptions,
    onSearchChange: props.onSearchChange,
    searchFn: props.searchFn,
    searchDebounceMs: props.searchDebounceMs,
    loading: props.loading,
    error: props.error,
    onRetry: props.onRetry,
    onCreate: props.onCreate,
    isOpen: props.isOpen,
    defaultOpen: props.defaultOpen,
    onOpenChange: props.onOpenChange,
    pinSelected: props.multiple !== false,
    ...(props.multiple === false
      ? {
          multiple: false,
          value: props.value,
          onValueChange: (value) => change(value === null ? [] : [value]),
        }
      : { multiple: true, value: props.value, onValueChange: change }),
  });
  const isRemote =
    props.onSearchChange !== undefined || props.searchFn !== undefined;
  const canSelectAll = selectAll && combobox.multiple && !isRemote;
  return {
    combobox,
    listProps: {
      label: props.label,
      combobox,
      searchable: needsSearch({
        searchable,
        isRemote,
        count: options?.length ?? 0,
      }),
      searchPlaceholder,
      emptyText,
      createLabel,
      canClear: !props.atDefault,
      onSelectAll: canSelectAll
        ? () => {
            // During a search, "all" means what the search found.
            const found = filterOptions(options ?? [], combobox.query)
              .filter(({ disabled }) => !disabled)
              .map(({ value }) => value);
            change([...new Set([...combobox.values, ...found])]);
          }
        : undefined,
    },
  };
};

/**
 * A compact toolbar chip that filters by one or more values. It opens a list to
 * search and tick, in a popover on wide screens and a bottom sheet on phones.
 */
export const SearchableFilter = (props: SearchableFilterProps) => {
  const {
    label,
    icon,
    clearable = true,
    compact,
    disabled,
    atDefault = false,
    testID,
    style,
  } = props;
  const slot = useSlots("SearchableFilter", props.styles);
  // The list looks like the theme's other lists. The chip does not start there.
  const listSlot = useSlots("SearchableFilter", props.styles, "Select");
  const { combobox, listProps } = useFilterOptions(props);
  const { isOpen, close, multiple, selectedOptions, values } = combobox;
  return (
    <FilterChip
      label={label}
      icon={icon}
      summary={summarizeChoices(selectedOptions)}
      description={describeChoices(selectedOptions)}
      isOpen={isOpen}
      onClose={close}
      triggerProps={{
        ...combobox.getTriggerProps(),
        ...webProps({ "aria-haspopup": "dialog", "aria-controls": undefined }),
      }}
      atDefault={atDefault}
      onClear={
        clearable && !atDefault && values.length > 0
          ? combobox.clear
          : undefined
      }
      disabled={disabled}
      slot={slot}
      style={style}
      testID={testID}
      popoverSlot={(base) => listSlot("popover", base)}
      panelSize={panelSize}
      scrollable={false}
      hasDone={multiple}
      compact={compact}
    >
      <FilterOptionList {...listProps} slot={listSlot} paging={props} />
    </FilterChip>
  );
};

const panelSize = { minWidth: 288, maxHeight: 400 };
