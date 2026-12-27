import { View } from "react-native";
import {
  useCombobox,
  type ComboboxBehavior,
  type ComboboxSelection,
} from "../hooks/useCombobox";
import { useResponsive } from "../platform/useResponsive";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles } from "../theme/ThemeProvider";
import { Button } from "./Button";
import { CreateRow, SearchStatus } from "./comboboxParts";
import { PickerField, type PickerFieldProps } from "./PickerField";
import { RemovableChip } from "./RemovableChip";
import { OptionList, type SelectOption } from "./Select";

export type ComboboxProps = SlotProps<"Combobox"> &
  Omit<PickerFieldProps, "onClose" | "error"> &
  ComboboxSelection &
  ComboboxBehavior<SelectOption> & {
    /** A problem with the choice, under the field. `error` is for the search. */
    fieldError?: string;
    /** The words on the "Create" row. Defaults to `Create "…"`. */
    createLabel?: (query: string) => string;
    /** Shown when a search finds nothing. */
    emptyText?: string;
    searchPlaceholder?: string;
  };

/**
 * Picks one or more records from a list your server searches. With `multiple`,
 * picks show as chips that stay while the search changes.
 */
export const Combobox = (props: ComboboxProps) => {
  const {
    label,
    helperText,
    fieldError,
    required,
    placeholder,
    clearable = false,
    disabled = false,
    invalid,
    size,
    testID,
    createLabel = (query) => `Create “${query}”`,
    emptyText,
    searchPlaceholder = "Search",
    styles: slotStyles,
    style,
  } = props;
  const styles = useStyles();
  const { isWide } = useResponsive();
  const slot = useSlots("Combobox", slotStyles, "Select");
  // Chips look the same as the ones above a list.
  const filterSlot = useSlots("FilterBar", undefined);
  const combobox = useCombobox<SelectOption>(props);
  const { multiple, selectedOptions, values } = combobox;
  const name = props["aria-label"] ?? label ?? placeholder ?? "Options";
  const first = selectedOptions[0];
  const chips = multiple && values.length > 0 && (
    <View
      role="group"
      aria-label={`Selected ${name.toLowerCase()}`}
      style={styles.chips}
    >
      {selectedOptions.map((option) => (
        <RemovableChip
          key={option.value}
          label={option.label}
          actionLabel={`Remove ${option.label}`}
          compact
          disabled={disabled}
          chipStyle={(base) => slot("chip", filterSlot("chip", base))}
          labelStyle={(base) =>
            slot("chipLabel", filterSlot("chipLabel", base))
          }
          onRemove={() => combobox.removeValue(option.value)}
        />
      ))}
    </View>
  );
  const fallback = multiple ? "Add" : "Select";
  return (
    <PickerField
      field={{
        label,
        helperText,
        "aria-label": props["aria-label"],
        error: fieldError,
        invalid,
        required,
        placeholder: placeholder ?? fallback,
        disabled,
        size,
        testID,
      }}
      text={multiple ? null : (first?.label ?? null)}
      spokenText={
        selectedOptions.map((option) => option.label).join(", ") || undefined
      }
      chips={chips}
      isOpen={combobox.isOpen}
      onClose={combobox.close}
      triggerProps={combobox.getTriggerProps()}
      onClear={clearable && values.length > 0 ? combobox.clear : undefined}
      measureKey={values.join()}
      slot={slot}
      style={style}
      scrollable={false}
      footer={
        multiple ? <Button onPress={combobox.close}>Done</Button> : undefined
      }
    >
      <OptionList
        name={name}
        select={combobox}
        slot={slot}
        searchable
        searchPlaceholder={searchPlaceholder}
        emptyText={
          combobox.isSearching || combobox.error || combobox.canCreate
            ? null
            : (emptyText ??
              (combobox.query.trim() === ""
                ? "Nothing to choose from"
                : undefined))
        }
        before={
          <>
            {/* A sheet covers the field, so it shows the chips again. */}
            {!isWide && chips && <View style={styles.sheetChips}>{chips}</View>}
            <SearchStatus
              combobox={combobox}
              frameStyle={(base) => slot("status", base)}
              textStyle={(base) => slot("statusText", base)}
            />
          </>
        }
        after={
          combobox.canCreate && (
            <CreateRow
              combobox={combobox}
              label={createLabel(combobox.query.trim())}
              frameStyle={(active, base) =>
                slot(["createOption", active && "optionActive"], base)
              }
              labelStyle={(base) => slot("createLabel", base)}
            />
          )
        }
      />
    </PickerField>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  chips: {
    flexDirection: "row",
    flexShrink: 1,
    flexWrap: "wrap",
    gap: spacing.xs,
    maxWidth: "100%",
    paddingVertical: spacing.xs,
  },
  sheetChips: { paddingHorizontal: spacing.xl, paddingTop: spacing.xs },
}));
