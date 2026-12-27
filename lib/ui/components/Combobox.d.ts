import { type ComboboxBehavior, type ComboboxSelection } from "../hooks/useCombobox.js";
import { type SlotProps } from "../theme/slots.js";
import { type PickerFieldProps } from "./PickerField.js";
import { type SelectOption } from "./Select.js";
export type ComboboxProps = SlotProps<"Combobox"> & Omit<PickerFieldProps, "onClose" | "error"> & ComboboxSelection & ComboboxBehavior<SelectOption> & {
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
export declare const Combobox: (props: ComboboxProps) => import("react").JSX.Element;
