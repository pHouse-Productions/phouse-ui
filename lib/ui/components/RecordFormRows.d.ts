import { type ReactNode } from "react";
import type { useFocusChain } from "../keyboard/useFocusChain.js";
import type { SlotResolver } from "../theme/slots.js";
import { type RecordFormErrors, type RecordFormFieldRenderProps, type RecordFormMode, type RecordFormRowsField } from "./recordFormModel.js";
type Row = Readonly<Record<string, unknown>>;
/** Rows of the same fields, which someone adds, removes and puts in order. */
export declare const RecordFormRows: ({ field, value, errors, disabled, mode, renderField, onChange, onBlur, getInputProps, slot, }: {
    field: RecordFormRowsField;
    value: unknown;
    errors: RecordFormErrors;
    disabled: boolean;
    mode: RecordFormMode;
    renderField?: (props: RecordFormFieldRenderProps) => ReactNode;
    onChange: (rows: readonly Row[]) => void;
    onBlur: (path: string) => void;
    getInputProps: ReturnType<typeof useFocusChain<string>>["getInputProps"];
    slot: SlotResolver<"RecordForm">;
}) => import("react").JSX.Element;
export {};
