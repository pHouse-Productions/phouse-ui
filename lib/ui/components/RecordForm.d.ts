import type { ReactNode } from "react";
import { type UseAiFormFillOptions } from "../hooks/useAiFormFill.js";
import { type RecordFormState, type UseRecordFormOptions } from "../hooks/useRecordForm.js";
import { type SlotProps } from "../theme/slots.js";
import { type AiFillBarOptions } from "./AiFillBar.js";
import type { RecordFormSchema } from "./recordFormModel.js";
export type RecordFormProps<Schema extends RecordFormSchema> = Omit<UseRecordFormOptions<Schema>, "onInvalid" | "onSubmit"> & ({
    onSubmit: UseRecordFormOptions<Schema>["onSubmit"];
    form?: undefined;
} | {
    /**
     * Drives the form from outside, such as with `useOperationForm` in
     * app-kit. It brings its own `onSubmit`.
     */
    form: RecordFormState<Schema>;
    onSubmit?: undefined;
}) & SlotProps<"RecordForm"> & {
    onCancel?: () => void;
    submitLabel?: string;
    cancelLabel?: string;
    /**
     * Turns pasted text into suggested values, and shows an `AiFillBar`. Saving
     * waits until a person accepts or undoes every suggestion.
     */
    onAiFill?: UseAiFormFillOptions<string>["onAiFill"];
    /** Wording, samples and the file picker of the `AiFillBar`. */
    aiFill?: Omit<AiFillBarOptions, "disabled">;
    /** Set false to leave out the iOS bar with Previous, Next and Done. */
    keyboardToolbar?: boolean;
    /** Turns off saving and says why, such as "Files are still uploading." */
    waitingFor?: string;
    /** More controls above the buttons, such as a `FileField`. */
    children?: ReactNode;
};
export declare const RecordForm: <Schema extends RecordFormSchema>({ onCancel, submitLabel, cancelLabel, onAiFill, aiFill, keyboardToolbar, waitingFor, children, form: givenForm, onSubmit, styles: slotStyles, style, ...options }: RecordFormProps<Schema>) => import("react").JSX.Element;
