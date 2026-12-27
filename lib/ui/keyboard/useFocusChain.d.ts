import type { TextInputInstance } from "react-native";
import { type FocusChainField } from "./focusChain.js";
export type UseFocusChainOptions<Name extends string> = {
    /** Every field in reading order. Disabled and non-text ones are skipped. */
    fields: readonly FocusChainField<Name>[];
    /** Runs for the return key on the last field. */
    onDone?: () => void;
    /** Set false when Return should finish from any field, as in a browser. */
    moveOnReturn?: boolean;
};
/**
 * Next, Next, Done. The return key moves through a form's text fields, and
 * `getToolbarProps` wires a `KeyboardToolbar` for the fields it cannot help.
 */
export declare const useFocusChain: <Name extends string>({ fields, onDone, moveOnReturn, }: UseFocusChainOptions<Name>) => {
    /** The field that had focus last. */
    focused: Name | null;
    focus: (name: Name | null) => void;
    /** Spread on each `Input` or `TextArea`. */
    getInputProps: (name: Name) => {
        returnKeyType?: "done" | "next" | undefined;
        submitBehavior?: "submit" | "blurAndSubmit" | undefined;
        onSubmitEditing?: (() => void) | undefined;
        inputAccessoryViewID?: string | undefined;
        ref: (node: TextInputInstance | null) => void;
        onFocus: () => void;
    };
    /** Spread on one `KeyboardToolbar` next to the fields. */
    getToolbarProps: () => {
        id: string;
        onPrevious: () => void;
        onNext: () => void;
        canGoPrevious: boolean;
        canGoNext: boolean;
    };
};
