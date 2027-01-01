import { type ReactNode, type Ref } from "react";
import { type ScrollViewInstance } from "react-native";
import { type UseAiFormFillOptions } from "../hooks/useAiFormFill.js";
import { type RecordFormState, type UseRecordFormOptions } from "../hooks/useRecordForm.js";
import { type SlotProps } from "../theme/slots.js";
import { type AiFillBarOptions } from "./AiFillBar.js";
import { type RecordFormField, type RecordFormFieldRenderProps, type RecordFormInput, type RecordFormSchema } from "./recordFormModel.js";
import { type GridColumns } from "./ResponsiveGrid.js";
/** The parts of a form, to place yourself. */
export type RecordFormLayout = {
    /** The fields. Put them where they scroll. */
    body: ReactNode;
    /** Messages about saving, `footerSlot` and the buttons. */
    footer: ReactNode;
    isDirty: boolean;
    isSubmitting: boolean;
    /** The record was saved, but a step after it failed. Saving again retries that step. */
    afterSavePending?: boolean;
};
/** One visual group of fields inside `RecordForm`. */
export type RecordFormSection<Name extends string = string, TValues = Readonly<Record<string, unknown>>> = {
    /** Optional heading shown above the section's fields. */
    title?: string;
    /** Field names (referencing `fields`) or inline `RecordFormField` definitions. */
    fields: readonly (Name | RecordFormField<Name, TValues>)[];
    /**
     * Makes this section collapsible behind a toggle header.
     * `true` starts closed; `false` starts open; omit for a static section.
     */
    collapsed?: boolean;
};
type RecordFormFieldsProp<Name extends string, TValues> = {
    fields: readonly RecordFormField<Name>[];
    /** Optional titled and/or collapsible groups. Refer to `fields` by name or inline them. */
    sections?: readonly RecordFormSection<Name, TValues>[];
} | {
    fields?: readonly RecordFormField<Name>[];
    /** Titled and/or collapsible field groups. */
    sections: readonly RecordFormSection<Name, TValues>[];
};
export type RecordFormProps<Schema extends RecordFormSchema, TValues extends Readonly<Record<string, unknown>> = Record<string, unknown>> = Omit<UseRecordFormOptions<Schema>, "onInvalid" | "onSubmit" | "fields"> & RecordFormFieldsProp<keyof RecordFormInput<Schema> & string, TValues> & ({
    onSubmit: UseRecordFormOptions<Schema>["onSubmit"];
    form?: undefined;
} | {
    /**
     * Drives the form from outside, such as with `useOperationForm` in
     * app-kit. It brings its own `onSubmit` and `formatError`.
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
    aiFill?: Omit<AiFillBarOptions, "disabled"> & Pick<UseAiFormFillOptions<string>, "mode" | "mapValue">;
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
    /**
     * Keeps the buttons in view below the fields, which scroll. The form then fills
     * its parent, which needs a height.
     */
    pinnedFooter?: boolean;
    /**
     * Places the fields and the footer yourself, such as in a `Drawer` or `Dialog`
     * with `footerDock={footer}`.
     */
    renderLayout?: (layout: RecordFormLayout) => ReactNode;
    /** Passed on to `renderLayout`, for a form that saves in two steps. */
    afterSavePending?: boolean;
    /**
     * Runs with true once there are unsaved changes, and with false when they are
     * saved, undone or gone with the form.
     */
    onDirtyChange?: (dirty: boolean) => void;
    /** Set false to leave out the iOS bar with Previous, Next and Done. */
    keyboardToolbar?: boolean;
    /** Turns off saving and says why, such as "Files are still uploading." */
    waitingFor?: string;
    /** More controls above the buttons, such as a `FileField`. */
    children?: ReactNode;
};
export declare const RecordForm: <Schema extends RecordFormSchema, TValues extends Readonly<Record<string, unknown>> = Record<string, unknown>>({ onCancel, submitLabel, cancelLabel, onAiFill, aiFill, renderField, columns, scrollRef, scrollEnabled, footerSlot, pinnedFooter, renderLayout, afterSavePending, onDirtyChange, keyboardToolbar, waitingFor, children, form: givenForm, onSubmit, styles: slotStyles, style, fields: givenFields, sections, ...options }: RecordFormProps<Schema, TValues>) => string | number | bigint | boolean | Iterable<ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<ReactNode> | null | undefined> | import("react").JSX.Element | null | undefined;
export {};
