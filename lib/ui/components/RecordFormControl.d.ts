import type { ReactNode } from "react";
import type { useFocusChain } from "../keyboard/useFocusChain.js";
import type { RecordFormDraft, RecordFormField, RecordFormFieldRenderProps } from "./recordFormModel.js";
/** The control for one field, whatever its kind. Rows have their own component. */
export declare const FormControl: <Name extends string, TValues extends Readonly<Record<string, unknown>>>({ field, draft, error, disabled, renderField, onChange, onBlur, inputProps, path, }: {
    field: Exclude<RecordFormField<Name>, {
        kind: "rows";
    }>;
    draft: RecordFormDraft<TValues>;
    error: string | undefined;
    disabled: boolean;
    renderField?: (props: RecordFormFieldRenderProps<Name, TValues>) => ReactNode;
    onChange: (value: unknown) => void;
    onBlur: () => void;
    /** Focus order and return key, for the text controls. */
    inputProps: ReturnType<ReturnType<typeof useFocusChain>["getInputProps"]>;
    /** Tells the same field in several rows apart. */
    path?: string;
}) => string | number | bigint | boolean | Iterable<ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<ReactNode> | null | undefined> | import("react").JSX.Element | null | undefined;
