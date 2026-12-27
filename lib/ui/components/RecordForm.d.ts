import type { ReactNode, Ref } from "react";
import { type ScrollViewInstance } from "react-native";
import { type UseAiFormFillOptions } from "../hooks/useAiFormFill.js";
import { type RecordFormState, type UseRecordFormOptions } from "../hooks/useRecordForm.js";
import { type SlotProps } from "../theme/slots.js";
import { type AiFillBarOptions } from "./AiFillBar.js";
import type { RecordFormFieldRenderProps, RecordFormInput, RecordFormSchema } from "./recordFormModel.js";
import { type GridColumns } from "./ResponsiveGrid.js";
export type RecordFormProps<Schema extends RecordFormSchema, TValues extends Readonly<Record<string, unknown>> = RecordFormInput<Schema>> = Omit<UseRecordFormOptions<Schema, TValues>, "onInvalid" | "onSubmit"> & ({
    onSubmit: UseRecordFormOptions<Schema, TValues>["onSubmit"];
    form?: undefined;
} | {
    /**
     * Drives the form from outside, such as with `useOperationForm` in
     * app-kit. It brings its own `onSubmit`.
     */
    form: RecordFormState<Schema, TValues>;
    onSubmit?: undefined;
}) & SlotProps<"RecordForm"> & {
    onCancel?: () => void;
    submitLabel?: string;
    cancelLabel?: string;
    /**
     * Turns pasted text into suggested values, and shows an `AiFillBar`. Saving
     * waits until a person accepts or undoes every suggestion in `review` mode.
     */
    onAiFill?: UseAiFormFillOptions<string>["onAiFill"];
    /** Wording, samples, mode, notices extras and file picker of the `AiFillBar`. */
    aiFill?: Omit<AiFillBarOptions, "disabled"> & Pick<UseAiFormFillOptions<string>, "mode">;
    /** Fallback renderer for fields with `kind: "custom"`. */
    renderField?: (props: RecordFormFieldRenderProps<keyof RecordFormInput<Schema> & string, TValues>) => ReactNode;
    /** Optional responsive column layout. Fields with `fullWidth` span all columns. */
    columns?: GridColumns;
    /** Ref forwarded to the ScrollView when scrollable mode is enabled. */
    scrollRef?: Ref<ScrollViewInstance>;
    /** Enables a scrollable form wrapper and lets embedded pads disable scrolling. */
    scrollEnabled?: boolean;
    /** Extra content rendered in the footer alongside the submit/cancel actions. */
    footerSlot?: ReactNode;
    /** Set false to leave out the iOS bar with Previous, Next and Done. */
    keyboardToolbar?: boolean;
    /** Turns off saving and says why, such as "Files are still uploading." */
    waitingFor?: string;
    /** More controls above the buttons, such as a `FileField`. */
    children?: ReactNode;
};
export declare const RecordForm: <Schema extends RecordFormSchema, TValues extends Readonly<Record<string, unknown>> = RecordFormInput<Schema>>({ onCancel, submitLabel, cancelLabel, onAiFill, aiFill, renderField, columns, scrollRef, scrollEnabled, footerSlot, keyboardToolbar, waitingFor, children, form: givenForm, onSubmit, styles: slotStyles, style, ...options }: RecordFormProps<Schema, TValues>) => import("react").JSX.Element;
